/**
 * Carga en la base lo que extrajo extraer_excel.py (resources/importacion/datos.json):
 *  1. Vacía todos los datos (torneos, partidos, jugadores, cobros, caja, sedes, historial y usuarios),
 *     salvo el catálogo de conceptos de cobro.
 *  2. Crea el administrador principal (Superadmin) y da de baja a los demás usuarios.
 *  3. Crea los torneos 2026 con los equipos del club y sus planteles, y carga el padrón.
 *  4. Archiva los torneos ya jugados en el historial (tabla por zona, podio, goleadores y tarjetas del club).
 *
 * Todo corre en una sola transacción: si algo falla, no se cambia nada.
 * La contraseña del administrador no se guarda en ningún archivo: se pasa por variable de entorno.
 *
 * Uso:
 *   IMPORT_ADMIN_EMAIL=... IMPORT_ADMIN_PASSWORD=... node scripts/importacion/cargar_excel.js --probar   (hace todo y lo revierte)
 *   IMPORT_ADMIN_EMAIL=... IMPORT_ADMIN_PASSWORD=... node scripts/importacion/cargar_excel.js --confirmar
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { getPool } = require('../../config/db');

const DATOS = path.join(__dirname, '../../../resources/importacion/datos.json');
const TEMPORADA_ACTUAL = 2026;
const CATEGORIA_DIVISION = {
  'Primera Masculino': 'Primera', 'Primera Femenino': 'Primera', 'Tercera Masculino': 'Tercera',
  'Cuarta Masculino': 'Cuarta', 'Inferiores Femenino (5ta y 6ta)': 'Inferiores',
};

async function vaciar(client) {
  // Se cortan primero las referencias cruzadas
  await client.query(`UPDATE public.partido SET id_llave = NULL WHERE id_llave IS NOT NULL`);
  await client.query(`UPDATE public.llave_playoff SET id_partido = NULL, id_llave_siguiente = NULL`);
  await client.query(`UPDATE public.division SET id_equipo_campeon = NULL`);
  await client.query(`UPDATE public.perfil_usuario SET id_division_asignada = NULL`);
  const tablas = [
    'partido_estadistica_jugador', 'sancion_jugador', 'gasto_club', 'pago_cargo', 'cargo_jugador', 'cuota_jugador',
    'partido', 'llave_playoff', 'clasificacion', 'historial_torneo', 'equipo_jugador', 'equipo_cuerpo_tecnico',
    'cuerpo_tecnico', 'jugador', 'equipo_logo', 'equipo', 'division', 'sede', 'intento_login',
  ];
  for (const t of tablas) await client.query(`DELETE FROM public.${t}`);
}

async function crearAdmin(client) {
  const email = String(process.env.IMPORT_ADMIN_EMAIL || '').trim().toLowerCase();
  const contrasena = process.env.IMPORT_ADMIN_PASSWORD || '';
  if (!email || contrasena.length < 8) throw new Error('Faltan IMPORT_ADMIN_EMAIL o IMPORT_ADMIN_PASSWORD (mínimo 8 caracteres).');
  const hash = await bcrypt.hash(contrasena, 10);
  const nombre = process.env.IMPORT_ADMIN_NOMBRE || 'Administrador principal';
  const { rows: existe } = await client.query(`SELECT id_perfil FROM public.perfil_usuario WHERE lower(email) = $1`, [email]);
  if (existe.length) {
    await client.query(
      `UPDATE public.perfil_usuario SET contrasena_hash = $1, rol = 'Superadmin', activo = TRUE, nombre_completo = $2 WHERE id_perfil = $3`,
      [hash, nombre, existe[0].id_perfil]
    );
  } else {
    await client.query(
      `INSERT INTO public.perfil_usuario (id_perfil, email, nombre_completo, rol, contrasena_hash, activo)
       VALUES (gen_random_uuid(), $1, $2, 'Superadmin', $3, TRUE)`,
      [email, nombre, hash]
    );
  }
  // Los demás usuarios (la cuenta temporal de la demo y los de prueba) quedan dados de baja
  const { rowCount } = await client.query(`UPDATE public.perfil_usuario SET activo = FALSE WHERE lower(email) <> $1 AND activo`, [email]);
  return { email, dadosDeBaja: rowCount };
}

async function cargarPadron(client, jugadores) {
  // Torneos 2026 con los equipos del club (los rivales y el fixture se cargan desde el panel)
  const divisiones = new Map();
  const equipos = new Map();
  for (const j of jugadores) {
    for (const e of j.equipos) {
      if (!divisiones.has(e.division)) {
        const { rows: [d] } = await client.query(
          `INSERT INTO public.division (nombre_division, categoria, genero, temporada) VALUES ($1, $2, $3, $4) RETURNING id_division`,
          [e.division, CATEGORIA_DIVISION[e.division] || null, e.genero, TEMPORADA_ACTUAL]
        );
        divisiones.set(e.division, d.id_division);
      }
      const clave = `${e.division}|${e.equipo}`;
      if (!equipos.has(clave)) {
        const idDivision = divisiones.get(e.division);
        const { rows: [eq] } = await client.query(
          `INSERT INTO public.equipo (id_division, nombre_equipo, es_argentinos_del_norte) VALUES ($1, $2, TRUE) RETURNING id_equipo`,
          [idDivision, e.equipo]
        );
        await client.query(`INSERT INTO public.clasificacion (id_division, id_equipo) VALUES ($1, $2)`, [idDivision, eq.id_equipo]);
        equipos.set(clave, eq.id_equipo);
      }
    }
  }

  let vinculos = 0;
  for (const j of jugadores) {
    const { rows: [nuevo] } = await client.query(
      `INSERT INTO public.jugador
         (nombre, apellido, dni, fecha_nacimiento, domicilio, obra_social, es_jugador_club, es_inactivo, fecha_baja)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, $8) RETURNING id_jugador`,
      [
        j.nombre || '', j.apellido || j.nombre_original, j.dni || '', j.fecha_nacimiento,
        j.domicilio ? j.domicilio.slice(0, 200) : null, j.obra_social ? j.obra_social.slice(0, 100) : null,
        Boolean(j.inactivo), j.inactivo ? `${TEMPORADA_ACTUAL}-11-01` : null,
      ]
    );
    for (const e of j.equipos) {
      await client.query(
        `INSERT INTO public.equipo_jugador (id_equipo, id_jugador, activo) VALUES ($1, $2, TRUE) ON CONFLICT (id_equipo, id_jugador) DO NOTHING`,
        [equipos.get(`${e.division}|${e.equipo}`), nuevo.id_jugador]
      );
      vinculos++;
    }
  }
  return { divisiones: divisiones.size, equipos: equipos.size, jugadores: jugadores.length, vinculos };
}

async function cargarHistorial(client, torneos) {
  for (const t of torneos) {
    const tabla = t.tabla.map((f, i) => ({ id_clasificacion: `h${i + 1}`, id_equipo: null, logo_url: null, nombre_corto: null, ...f }));
    // Goles del torneo: solo la primera fase, para no contar dos veces a quien jugó también la segunda
    const basicas = tabla.filter((f) => !f.zona || /^[A-Z]$/.test(f.zona));
    const totalGoles = basicas.reduce((s, f) => s + (f.goles_a_favor || 0), 0);
    const equiposDistintos = new Set(tabla.map((f) => f.nombre_equipo.toLowerCase())).size;
    const campeon = t.posiciones.find((p) => p.puesto === 'Campeon') || null;
    await client.query(
      `INSERT INTO public.historial_torneo
         (id_division, nombre_torneo, temporada, genero, categoria, id_equipo_campeon, nombre_equipo_campeon,
          logo_campeon_url, es_campeon_argentinos, fecha_finalizacion, tabla_posiciones, partidos_resultados,
          playoffs, goleadores_club, tarjetas_club, resumen_estadisticas, observaciones)
       VALUES (NULL, $1, $2, $3, $4, NULL, $5, NULL, $6, $7, $8, '[]', '[]', $9, $10, $11, $12)`,
      [
        t.nombre_torneo.slice(0, 150), t.temporada, t.genero, t.categoria, campeon ? campeon.nombre_equipo : null,
        Boolean(campeon?.es_argentinos_del_norte), `${t.fecha_finalizacion}T12:00:00-03:00`,
        JSON.stringify(tabla), JSON.stringify(t.goleadores), JSON.stringify(t.tarjetas),
        JSON.stringify({ total_equipos: equiposDistintos, total_partidos: 0, total_goles: totalGoles, posiciones_finales: t.posiciones }),
        `Importado de las planillas de la liga (${t.archivo}, hoja ${t.hoja}).`,
      ]
    );
  }
  return torneos.length;
}

async function main() {
  const probar = process.argv.includes('--probar');
  if (!probar && !process.argv.includes('--confirmar')) {
    console.log('Este script BORRA todos los datos y carga los de los Excel. Probá con --probar o ejecutá con --confirmar.');
    process.exit(1);
  }
  const datos = JSON.parse(fs.readFileSync(DATOS, 'utf8'));
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await vaciar(client);
    const admin = await crearAdmin(client);
    const padron = await cargarPadron(client, datos.jugadores);
    const historial = await cargarHistorial(client, datos.torneos);
    const { rows: [c] } = await client.query(
      `SELECT (SELECT count(*) FROM public.jugador)::int AS jugadores,
              (SELECT count(*) FROM public.jugador WHERE es_inactivo)::int AS de_baja,
              (SELECT count(*) FROM public.equipo_jugador)::int AS planteles,
              (SELECT count(*) FROM public.historial_torneo)::int AS historial,
              (SELECT count(*) FROM public.perfil_usuario WHERE activo)::int AS usuarios_activos,
              (SELECT count(*) FROM public.partido)::int AS partidos,
              (SELECT count(*) FROM public.gasto_club)::int AS caja`
    );
    console.log(`Administrador: ${admin.email} (otros usuarios dados de baja: ${admin.dadosDeBaja})`);
    console.log(`Torneos 2026: ${padron.divisiones} · equipos del club: ${padron.equipos} · jugadores: ${padron.jugadores} · lugares en planteles: ${padron.vinculos}`);
    console.log(`Historial: ${historial} torneos`);
    console.log('Control:', c);
    if (c.usuarios_activos !== 1 || c.partidos !== 0 || c.caja !== 0 || c.jugadores !== datos.jugadores.length) {
      throw new Error('El control final no coincide: no se guardó nada.');
    }
    await client.query(probar ? 'ROLLBACK' : 'COMMIT');
    console.log(probar ? 'Prueba OK: no se guardó nada (ROLLBACK).' : 'Importación guardada.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error en la importación:', err.message);
  process.exit(1);
});
