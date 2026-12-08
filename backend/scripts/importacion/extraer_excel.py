"""
Extrae de los Excel del club (resources/*.xlsx) el padrón actual y los torneos ya jugados, y los deja en
resources/importacion/datos.json para que los cargue scripts/importacion/cargar_excel.js.
resources/ está en .gitignore: los datos personales nunca se versionan.

Uso (desde la raíz del repo): python backend/scripts/importacion/extraer_excel.py
"""
import datetime
import json
import os
import re
import unicodedata

import openpyxl

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
RECURSOS = os.path.join(RAIZ, 'resources')
SALIDA = os.path.join(RECURSOS, 'importacion', 'datos.json')

# Nombres de pila frecuentes, para separar "Nombre Apellido" de "Apellido Nombre" cuando no hay coma
NOMBRES = set('''
abel abigail agostina agustin agustina aldana alejandro alejo alexis alvaro amalia ana andres andrea angel antonela
ariel axel barbara beatriz benjamin bautista braian brian bruno camila candela carla carlos carolina catalina cecilia
celeste cinthia cintia claudia cristian cristhian cynthia daiana dana daniel daniela dante david diego dylan elias
emanuel emilia emilse emma enzo erika esteban eugenia ezequiel facundo fabricio federico felipe felix fernando fiama
florencia franco gabriel gabriela gaston german gisela gonzalo guadalupe guillermo gustavo hector hernan hugo ignacio
ines isaias isabel ismael ivan ivana jazmin javier jeronimo jimena joaquin jonathan jorge jose josefina juan juana
julian julieta karina lara laura lautaro leandro leila leire leonel lisandro lorena lourdes lucas lucia luciana luciano
luis lujan luz macarena malena marcelo marcos maria mariana mariano marina martin martina mateo matias mauricio mauro
maximiliano melina micaela miguel milagros morena nadia nahiara nahuel nancy natasha nehemias nicolas nicole noelia
nora oriana oscar pablo patricio paula paulina pedro rafael ramiro raul ricardo roberto rocio rodrigo romina rosario
ruth sabrina samuel santiago santino sara sebastian sergio silvana silvia sofia tadeo thiago tomas uriel valentin
valentina valeria vanesa veronica victor xiomara yamila zoe
brisa roman joel geronimo genaro lazaro claudio mirco aron lionel serena constanza franchesca giuliana
'''.split())


def sin_acentos(t):
    return ''.join(c for c in unicodedata.normalize('NFD', str(t)) if unicodedata.category(c) != 'Mn')


def clave_nombre(t):
    """Conjunto de palabras normalizadas, para reconocer a la misma persona escrita en otro orden."""
    return frozenset(w for w in re.split(r'[\s,]+', sin_acentos(t).lower()) if len(w) > 1)


def titulo(t):
    return ' '.join(p[:1].upper() + p[1:].lower() if p.isupper() or p.islower() else p for p in str(t).split())


def separar_nombre(completo):
    """('Apellido', 'Nombre'). Con coma: 'Apellido, Nombre'. Sin coma se adivina con la lista de nombres de pila;
    si no se puede, todo va al apellido (se revisa después desde la ficha)."""
    # "Ignacio Gonzalez - 3ra": lo que va después de un guion es una nota, no parte del nombre
    t = re.sub(r'\s+-\s+.*$', '', str(completo))
    t = re.sub(r'\s+', ' ', t.replace('-', ' ')).strip(' ,')
    if ',' in t:
        ap, no = t.split(',', 1)
        return titulo(ap.strip()), titulo(no.strip())
    w = t.split(' ')
    es_nombre = [sin_acentos(x).lower() in NOMBRES for x in w]
    if len(w) == 1:
        return titulo(t), ''
    if es_nombre[0]:
        k = 1
        while k < len(w) - 1 and es_nombre[k] and k < 3:
            k += 1
        return titulo(' '.join(w[k:])), titulo(' '.join(w[:k]))
    if any(es_nombre):
        k = es_nombre.index(True)
        return titulo(' '.join(w[:k])), titulo(' '.join(w[k:]))
    return titulo(t), ''


def a_fecha(v):
    if isinstance(v, datetime.datetime):
        return v.date().isoformat()
    if isinstance(v, datetime.date):
        return v.isoformat()
    return None


def a_dni(v):
    if v is None:
        return ''
    s = re.sub(r'\D', '', str(v).split('.')[0])
    return s if 6 <= len(s) <= 9 else ''


# ─── Padrón actual (hoja Seg 26 + planillas Masc/Fem 26) ────────────────────
# Cada bloque de la hoja Seg es un equipo del club. El primer "1ra AZUL" es masculino y el segundo, femenino.
EQUIPOS_SEG = {
    '1ra blanco masculino': ('Primera Masculino', 'Masculino', 'Argentinos del Norte Blanco'),
    '3ra masculino': ('Tercera Masculino', 'Masculino', 'Argentinos del Norte'),
    '4ta masculino': ('Cuarta Masculino', 'Masculino', 'Argentinos del Norte'),
    '1ra celeste': ('Primera Femenino', 'Femenino', 'Argentinos del Norte Celeste'),
    '1ra blanco femenino': ('Primera Femenino', 'Femenino', 'Argentinos del Norte Blanco'),
    '5ta y 6ta femenino': ('Inferiores Femenino (5ta y 6ta)', 'Femenino', 'Argentinos del Norte'),
}


def leer_padron(wb):
    ws = wb[[n for n in wb.sheetnames if n.startswith('Seg 26')][0]]
    jugadores = []
    equipo = None
    azules = 0
    for row in ws.iter_rows(min_row=1, max_col=16, values_only=True):
        c0, c1, c2 = row[0], row[1], row[2]
        if isinstance(c1, str) and c2 == 'DNI':
            nombre_bloque = c1.strip().lower()
            if nombre_bloque == '1ra azul':
                azules += 1
                equipo = ('Primera Masculino', 'Masculino', 'Argentinos del Norte Azul') if azules == 1 \
                    else ('Primera Femenino', 'Femenino', 'Argentinos del Norte Azul')
            else:
                equipo = EQUIPOS_SEG.get(nombre_bloque)
            continue
        if isinstance(c1, str) and c1.strip().lower() == 'jugador':
            equipo = None  # lista de fichajes al final de la hoja: no es un plantel
            continue
        if not equipo or not isinstance(c1, str) or not c1.strip() or c0 is None:
            continue
        apellido, nombre = separar_nombre(c1)
        obra = row[15] if len(row) > 15 else None
        obra = None if obra is None or str(obra).strip().upper() in ('NO', '-', '') else str(obra).strip()
        jugadores.append({
            'nombre_original': c1.strip(), 'apellido': apellido, 'nombre': nombre,
            'dni': a_dni(c2), 'fecha_nacimiento': a_fecha(row[3]),
            'domicilio': (str(row[14]).strip() if len(row) > 14 and row[14] else None),
            'obra_social': obra, 'genero': equipo[1],
            'equipos': [{'division': equipo[0], 'genero': equipo[1], 'equipo': equipo[2]}],
            'inactivo': False,
        })
    return jugadores


# Bloques de las planillas Masc/Fem 26: solo para sumar a quien no está en Seg y marcar las bajas
EQUIPOS_PLANILLA = {
    ('Masculino', '1ra azul'): ('Primera Masculino', 'Argentinos del Norte Azul'),
    ('Masculino', '1ra blanco'): ('Primera Masculino', 'Argentinos del Norte Blanco'),
    ('Masculino', '3ra'): ('Tercera Masculino', 'Argentinos del Norte'),
    ('Masculino', '3ra masculino'): ('Tercera Masculino', 'Argentinos del Norte'),
    ('Masculino', '4ta'): ('Cuarta Masculino', 'Argentinos del Norte'),
    ('Masculino', '4ta masculino'): ('Cuarta Masculino', 'Argentinos del Norte'),
    ('Femenino', '1ra azul'): ('Primera Femenino', 'Argentinos del Norte Azul'),
    ('Femenino', '1ra blanco'): ('Primera Femenino', 'Argentinos del Norte Blanco'),
    ('Femenino', '1ra celeste'): ('Primera Femenino', 'Argentinos del Norte Celeste'),
}


def leer_planilla(wb, prefijo, genero):
    ws = wb[[n for n in wb.sheetnames if n.startswith(prefijo)][0]]
    filas = []
    equipo = None
    for row in ws.iter_rows(min_row=1, max_col=20, values_only=True):
        c0, c1 = row[0], row[1]
        if isinstance(c1, str) and c0 is None and (genero, c1.strip().lower()) in EQUIPOS_PLANILLA:
            equipo = EQUIPOS_PLANILLA[(genero, c1.strip().lower())]
            continue
        if c0 is None and isinstance(c1, str) and not any(isinstance(x, (int, float)) for x in row[2:]):
            # Otro encabezado (gastos, viajes, etc.): termina el bloque
            if not (genero, c1.strip().lower()) in EQUIPOS_PLANILLA:
                equipo = None
            continue
        if not equipo or not isinstance(c1, str) or not c1.strip() or c0 is None:
            continue
        valores = [str(x).strip().upper() for x in row[2:] if x is not None]
        filas.append({'nombre_original': c1.strip(' -'), 'equipo': equipo, 'baja': 'BAJA' in valores})
    return filas


def armar_padron(wb):
    jugadores = leer_padron(wb)
    por_dni = {}
    unicos = []
    for j in jugadores:
        clave = j['dni'] or clave_nombre(j['nombre_original'])
        previo = por_dni.get(clave)
        if previo:
            for e in j['equipos']:
                if e not in previo['equipos']:
                    previo['equipos'].append(e)
            continue
        por_dni[clave] = j
        unicos.append(j)

    def buscar(nombre):
        k = clave_nombre(nombre)
        for j in unicos:
            kj = clave_nombre(j['nombre_original'])
            if k == kj or (len(k) >= 2 and k <= kj) or (len(kj) >= 2 and kj <= k):
                return j
        return None

    agregados = 0
    for prefijo, genero in (('Masc 26', 'Masculino'), ('Fem 26', 'Femenino')):
        for f in leer_planilla(wb, prefijo, genero):
            j = buscar(f['nombre_original'])
            division, equipo = f['equipo']
            e = {'division': division, 'genero': genero, 'equipo': equipo}
            if j:
                if e not in j['equipos']:
                    j['equipos'].append(e)
                if f['baja']:
                    j['inactivo'] = True
                continue
            apellido, nombre = separar_nombre(f['nombre_original'])
            unicos.append({
                'nombre_original': f['nombre_original'], 'apellido': apellido, 'nombre': nombre, 'dni': '',
                'fecha_nacimiento': None, 'domicilio': None, 'obra_social': None, 'genero': genero,
                'equipos': [e], 'inactivo': f['baja'],
            })
            agregados += 1
    return unicos, agregados


# ─── Torneos ya jugados (planillas de estadísticas de la liga) ─────────────
FECHA_FIN = {
    '2019 2do Semestre Estadisticas.xlsx': '2019-12-15',
    '2021 1er Semestre Estadisticas.xlsx': '2021-07-15',
    '2021 2do Semestre Estadisticas.xlsx': '2021-12-15',
}
PUESTOS = ['Campeon', 'Sub-Campeon', 'Tercero', 'Cuarto']


def es_club(nombre):
    n = sin_acentos(nombre or '').lower()
    return 'argentinos del n' in n or 'arg del norte' in n or 'arg. del norte' in n


def num(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def leer_torneo(ws, archivo):
    filas = [list(r) for r in ws.iter_rows(min_row=1, max_row=ws.max_row, values_only=True)]
    titulo_t = next((str(c).strip() for c in (filas[2] if len(filas) > 2 else []) if isinstance(c, str) and c.strip()), ws.title)
    anio = re.search(r'(19|20)\d{2}', titulo_t)
    genero = 'Femenino' if re.search(r'femenin', titulo_t, re.I) or re.search(r'\bF$', ws.title) else 'Masculino'
    cat = re.search(r'(1ra|3ra|4ta|5ta)', titulo_t)
    categoria = {'1ra': 'Primera', '3ra': 'Tercera', '4ta': 'Cuarta', '5ta': 'Quinta'}.get(cat.group(1)) if cat else None

    # Tablas por zona: fila con 'PJ' y la celda anterior 'ZONA X'
    tabla = []
    vistos = set()
    for i, fila in enumerate(filas):
        for j, c in enumerate(fila):
            if c != 'PJ' or j == 0:
                continue
            etiqueta = fila[j - 1]
            if not (isinstance(etiqueta, str) and re.match(r'(?i)zona\s+\w', etiqueta.strip())):
                continue
            # "ZONA A" -> "A"; "Zona Campeonato ORO" -> "Campeonato Oro" (segunda fase)
            zona = titulo(re.sub(r'(?i)^zona\s+', '', etiqueta.strip()))
            for fila2 in filas[i + 1:]:
                nombre = fila2[j - 1] if j - 1 < len(fila2) else None
                pj = num(fila2[j]) if j < len(fila2) else None
                if not isinstance(nombre, str) or not nombre.strip() or pj is None:
                    break
                nombre = nombre.strip()
                if (zona, nombre) in vistos:
                    continue
                vistos.add((zona, nombre))
                v = [num(fila2[j + k]) if j + k < len(fila2) else None for k in range(8)]
                tabla.append({
                    'zona': zona, 'nombre_equipo': nombre, 'partidos_jugados': v[0] or 0, 'partidos_ganados': v[1] or 0,
                    'partidos_empatados': v[2] or 0, 'partidos_perdidos': v[3] or 0, 'goles_a_favor': v[4] or 0,
                    'goles_en_contra': v[5] or 0, 'diferencia_gol': v[6] if v[6] is not None else (v[4] or 0) - (v[5] or 0),
                    'puntos': v[7] or 0, 'es_argentinos_del_norte': es_club(nombre),
                })
    # Una sola zona: sin etiqueta de zona en la tabla pública
    if len({t['zona'] for t in tabla}) == 1:
        for t in tabla:
            t['zona'] = None
    tabla.sort(key=lambda t: (t['zona'] or '', -t['puntos'], -t['diferencia_gol'], -t['goles_a_favor']))

    # Goleadores y tarjetas: columnas 'Apellido y Nombres' | 'Club' | 'Goles' (o 'Amarilla' | 'Roja')
    goleadores, tarjetas = [], []
    for i, fila in enumerate(filas):
        for j, c in enumerate(fila):
            if c != 'Apellido y Nombres' or j + 2 >= len(fila):
                continue
            siguiente = fila[j + 2]
            if siguiente not in ('Goles', 'Amarilla'):
                continue
            for fila2 in filas[i + 1:]:
                nombre = fila2[j] if j < len(fila2) else None
                club = fila2[j + 1] if j + 1 < len(fila2) else None
                if not isinstance(nombre, str) or not nombre.strip():
                    if all(x is None for x in fila2[j:j + 3]):
                        break
                    continue
                if not es_club(club):
                    continue
                apellido, nombre_p = separar_nombre(nombre)
                if siguiente == 'Goles':
                    goles = num(fila2[j + 2])
                    if goles:
                        goleadores.append({'apellido': apellido, 'nombre': nombre_p, 'goles': goles, 'nombre_equipo': str(club).strip()})
                else:
                    am = num(fila2[j + 2]) or 0
                    ro = (num(fila2[j + 3]) or 0) if j + 3 < len(fila2) else 0
                    if am or ro:
                        tarjetas.append({'apellido': apellido, 'nombre': nombre_p, 'amarillas': am, 'rojas': ro, 'nombre_equipo': str(club).strip()})
    goleadores.sort(key=lambda g: -g['goles'])
    tarjetas.sort(key=lambda t: (-t['rojas'], -t['amarillas']))

    # Posiciones finales: 'Campeon' y el primer texto a su derecha
    posiciones = []
    for fila in filas:
        for j, c in enumerate(fila):
            if isinstance(c, str) and c.strip() in PUESTOS:
                equipo = next((x.strip() for x in fila[j + 1:j + 5] if isinstance(x, str) and x.strip()), None)
                if equipo and not any(p['puesto'] == c.strip() for p in posiciones):
                    posiciones.append({'puesto': c.strip(), 'nombre_equipo': equipo, 'es_argentinos_del_norte': es_club(equipo)})
    posiciones.sort(key=lambda p: PUESTOS.index(p['puesto']))

    return {
        'hoja': ws.title, 'archivo': archivo, 'nombre_torneo': titulo_t, 'temporada': int(anio.group(0)) if anio else None,
        'genero': genero, 'categoria': categoria, 'fecha_finalizacion': FECHA_FIN[archivo],
        'tabla': tabla, 'goleadores': goleadores, 'tarjetas': tarjetas, 'posiciones': posiciones,
    }


def main():
    wb = openpyxl.load_workbook(os.path.join(RECURSOS, 'Estructura AdN Futsal.xlsx'), read_only=True, data_only=True)
    jugadores, agregados = armar_padron(wb)
    torneos = []
    for archivo in FECHA_FIN:
        wbs = openpyxl.load_workbook(os.path.join(RECURSOS, archivo), read_only=True, data_only=True)
        for nombre in wbs.sheetnames:
            if nombre.startswith('Fix'):
                continue
            t = leer_torneo(wbs[nombre], archivo)
            if t['tabla']:
                torneos.append(t)
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    with open(SALIDA, 'w', encoding='utf-8') as f:
        json.dump({'jugadores': jugadores, 'torneos': torneos}, f, ensure_ascii=False, indent=1)
    sin_nombre = sum(1 for j in jugadores if not j['nombre'])
    print(f'Jugadores: {len(jugadores)} ({agregados} solo en planillas 2026, {sum(1 for j in jugadores if not j["dni"])} sin DNI, '
          f'{sin_nombre} con nombre y apellido sin separar, {sum(1 for j in jugadores if j["inactivo"])} de baja)')
    print(f'Torneos: {len(torneos)}')
    for t in torneos:
        zonas = sorted({x["zona"] for x in t["tabla"] if x["zona"]})
        print(f'  {t["temporada"]} {t["genero"][:3]} {t["nombre_torneo"][:60]:60} equipos={len(t["tabla"]):2} zonas={"".join(zonas) or "-":4} '
              f'goleadores={len(t["goleadores"]):2} tarjetas={len(t["tarjetas"]):2} podio={len(t["posiciones"])}')


if __name__ == '__main__':
    main()
