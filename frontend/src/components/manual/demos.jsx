// Animaciones del manual: cada una recorre una tarea real del panel con datos inventados.
import React from 'react';
import Demo from './Demo';
import { Ventana, Boton, Campo, Modal, Estado, Tabla, Aviso, Pestanias, Nombre } from './maqueta';
import { fila } from './fila';

const TABS_FINANZAS = ['Cuotas y deudas', 'Entradas y salidas', 'Balance'];

// ─── Cobrar una cuota ────────────────────────────────────────────────────────
function ListaCobros({ objetivo, pagado }) {
  return (
    <Ventana titulo="Finanzas del club" bajada="Cuotas de los jugadores, la plata que entra y sale, y el balance del año">
      <Pestanias activa="Cuotas y deudas" items={TABS_FINANZAS} />
      <Tabla
        plantilla="1.4fr 1.5fr 0.9fr"
        columnas={['Jugador', 'Situación', '']}
        filas={[
          fila(<Nombre sub="DNI 42.123.456">Pérez, Lucas</Nombre>,
            pagado ? <span className="text-emerald-700 font-bold text-[11px]">Sin deudas</span> : <span className="text-red-600 font-bold text-[11px]">Debe $20.000 vencido (1)</span>,
            <Boton chico objetivo={objetivo}>Ver y cobrar</Boton>),
          fila(<Nombre sub="DNI 43.987.120">Gómez, Valentina</Nombre>, <span className="text-emerald-700 font-bold text-[11px]">Sin deudas</span>, <Boton chico>Ver y cobrar</Boton>),
          fila(<Nombre sub="DNI 44.310.882">Ruiz, Tomás</Nombre>, <span className="text-slate-600 font-bold text-[11px]">$20.000 por vencer</span>, <Boton chico>Ver y cobrar</Boton>),
        ]}
      />
    </Ventana>
  );
}

function CuentaPerez({ children }) {
  return (
    <Modal titulo="Pérez, Lucas" bajada="Estado de cuenta" fondo={<ListaCobros />}>
      <div className="rounded-lg border border-slate-200 p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-title font-bold text-[13px]">Cuota mensual · Noviembre 2026</div>
            <div className="text-[10px] text-slate-500">Venció el 10/11/2026</div>
          </div>
          <div className="text-right">
            <div className="font-headline text-[16px]">$20.000</div>
          </div>
        </div>
        {children}
      </div>
    </Modal>
  );
}

const escenasCobrar = [
  {
    texto: 'En Finanzas, pestaña Cuotas y deudas, buscá al jugador y tocá Ver y cobrar.',
    pantalla: <ListaCobros objetivo />,
  },
  {
    texto: 'Se abre su estado de cuenta, con cada deuda por separado. Tocá Cobrar en la que te está pagando.',
    pantalla: (
      <CuentaPerez>
        <div className="mt-2 flex items-center justify-between">
          <Estado tipo="vencida">Vencida</Estado>
          <div className="flex gap-1.5"><Boton chico objetivo>Cobrar</Boton><Boton chico tono="claro">Más</Boton></div>
        </div>
      </CuentaPerez>
    ),
  },
  {
    texto: 'Revisá el monto (si paga una parte, cambialo), elegí cómo pagó y, si fue transferencia, anotá el número de operación.',
    pantalla: (
      <CuentaPerez>
        <div className="mt-3 bg-slate-50 rounded-lg p-2.5 grid grid-cols-3 gap-2">
          <Campo label="Monto ($)" valor="20000" />
          <Campo label="Método" valor="Transferencia" activo objetivo />
          <Campo label="N.º de operación" valor="88123" />
        </div>
      </CuentaPerez>
    ),
  },
  {
    texto: 'Anotá quién recibió la plata y tocá Confirmar.',
    pantalla: (
      <CuentaPerez>
        <div className="mt-3 bg-slate-50 rounded-lg p-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Campo label="Monto ($)" valor="20000" />
            <Campo label="Método" valor="Transferencia" />
            <Campo label="Recibido por" valor="Marcela (tesorera)" />
          </div>
          <Boton tono="azul" objetivo>Confirmar</Boton>
        </div>
      </CuentaPerez>
    ),
  },
  {
    texto: 'Listo: la deuda queda Pagada y la plata se anota sola en Entradas y salidas. No hace falta cargarla dos veces.',
    pantalla: (
      <CuentaPerez>
        <div className="mt-2 flex items-center justify-between">
          <span data-objetivo="1" data-clic="0"><Estado tipo="pagada">Pagada</Estado></span>
          <span className="text-[10px] text-slate-500">08/12/2026 · $20.000 · Transferencia n.º 88123</span>
        </div>
      </CuentaPerez>
    ),
  },
];

export const DemoCobrar = () => <Demo titulo="Cobrar una cuota" escenas={escenasCobrar} />;

// ─── Cargar la cuota del mes a un equipo ─────────────────────────────────────
function FormDeuda({ paso }) {
  return (
    <Modal titulo="Cargar cuota o deuda" bajada="Cobros" fondo={<ListaCobros />}>
      <Campo label="Qué se cobra *" valor="Cuota mensual" activo={paso === 0} objetivo={paso === 0} />
      <div className="grid grid-cols-4 gap-2">
        <Campo label="Monto ($) *" valor="20000" />
        <Campo label="Mes *" valor="Diciembre" activo={paso === 1} objetivo={paso === 1} />
        <Campo label="Año *" valor="2026" />
        <Campo label="Vence el *" valor="10/12/2026" />
      </div>
      <div className="flex gap-2 items-end">
        <div className="flex rounded-lg border border-slate-300 overflow-hidden text-[10px] font-headline uppercase tracking-wider">
          <span {...(paso === 2 ? { 'data-objetivo': '1', 'data-clic': '1' } : {})} className="px-3 py-2 bg-[#151f89] text-white">A un equipo</span>
          <span className="px-3 py-2 text-slate-500">A un jugador</span>
        </div>
        <Campo label="Equipo" valor="Primera Azul (Primera Masculino)" ancho="flex-1" activo={paso === 2} />
      </div>
      <div className="pt-1"><Boton objetivo={paso === 3}>Cargar deuda</Boton></div>
    </Modal>
  );
}

const escenasCuota = [
  {
    texto: 'En Finanzas, pestaña Cuotas y deudas, tocá Cargar cuota o deuda.',
    pantalla: (
      <Ventana titulo="Finanzas del club" acciones={<Boton objetivo>+ Cargar cuota o deuda</Boton>}>
        <Pestanias activa="Cuotas y deudas" items={TABS_FINANZAS} />
        <div className="grid grid-cols-4 gap-2">
          {[['18', 'Al día', 'text-emerald-700 bg-emerald-50'], fila('3', 'Con deuda vencida', 'text-amber-700 bg-amber-50'), fila('6', 'Sin cuotas cargadas', 'text-sky-700 bg-sky-50'), fila('2', 'Inactivo', 'text-slate-600 bg-slate-100')].map(([n, t, c]) => (
            <div key={t} className={`rounded-xl p-3 ${c}`}><div className="font-headline text-[26px]">{n}</div><div className="text-[10px] font-bold uppercase">{t}</div></div>
          ))}
        </div>
      </Ventana>
    ),
  },
  { texto: 'Escribí qué se cobra. Si ya existe, elegilo de la lista; si es algo nuevo, se crea solo al guardar.', pantalla: <FormDeuda paso={0} /> },
  { texto: 'Para la cuota mensual elegí el mes y el año. El monto y el vencimiento ya vienen propuestos: cambialos si hace falta.', pantalla: <FormDeuda paso={1} /> },
  { texto: 'Elegí A un equipo y el plantel: la cuota se carga a todos sus jugadores de una vez.', pantalla: <FormDeuda paso={2} /> },
  { texto: 'Tocá Cargar deuda.', pantalla: <FormDeuda paso={3} /> },
  {
    texto: 'Cada jugador del plantel queda con su cuota. Hasta el vencimiento figuran Al día; si se vence sin pagar, pasan a Debe.',
    pantalla: (
      <Ventana titulo="Finanzas del club">
        <Aviso>Se cargó Cuota mensual · Diciembre 2026 a 12 jugadores de Primera Azul.</Aviso>
        <Tabla
          plantilla="1.4fr 1.5fr 0.8fr"
          columnas={['Jugador', 'Situación', 'Estado']}
          filas={[
            fila(<Nombre>Pérez, Lucas</Nombre>, <span data-objetivo="1" data-clic="0" className="text-slate-600 font-bold text-[11px]">$20.000 por vencer</span>, <Estado tipo="aldia">Al día</Estado>),
            fila(<Nombre>Gómez, Valentina</Nombre>, <span className="text-slate-600 font-bold text-[11px]">$20.000 por vencer</span>, <Estado tipo="aldia">Al día</Estado>),
            fila(<Nombre>Ruiz, Tomás</Nombre>, <span className="text-slate-600 font-bold text-[11px]">$20.000 por vencer</span>, <Estado tipo="aldia">Al día</Estado>),
          ]}
        />
      </Ventana>
    ),
  },
];

export const DemoCargarCuota = () => <Demo titulo="Cargar la cuota del mes" escenas={escenasCuota} />;

// ─── Registrar un jugador ────────────────────────────────────────────────────
function Padron({ objetivo, conNuevo }) {
  const filas = [
    fila(<Nombre>Gómez, Valentina</Nombre>, '43987120', <Estado tipo="aldia">Al día</Estado>),
    fila(<Nombre>Ruiz, Tomás</Nombre>, '44310882', <Estado tipo="debe">Debe</Estado>),
  ];
  if (conNuevo) filas.unshift(fila(
    <span data-objetivo="1" data-clic="0"><Nombre sub="Primera Azul">Pérez, Lucas</Nombre></span>, '42123456', <Estado tipo="sin">Sin cuotas</Estado>,
  ));
  return (
    <Ventana titulo="Padrón de jugadores" bajada="Registro único de jugadores del club por DNI" acciones={<Boton objetivo={objetivo}>+ Registrar jugador en padrón</Boton>}>
      {conNuevo && <Aviso>Jugador incorporado al padrón.</Aviso>}
      <Tabla plantilla="1.6fr 1fr 0.9fr" columnas={['Socio / jugador', 'DNI', 'Cuota']} filas={filas} />
    </Ventana>
  );
}

function FormJugador({ paso }) {
  return (
    <Modal titulo="Alta de jugador / socio" bajada="Padrón único" fondo={<Padron />}>
      <div className="grid grid-cols-2 gap-2">
        <Campo label="Nombre *" valor="Lucas" />
        <Campo label="Apellido *" valor="Pérez" />
        <Campo label="DNI (único en el club) *" valor="42123456" activo={paso === 0} objetivo={paso === 0} />
        <Campo label="Fecha de nacimiento" valor="14/03/2004" />
        <Campo label="Teléfono" valor="381 555-0101" />
        <Campo label="Equipo del club" valor={paso >= 1 ? 'Primera Azul (Primera Masculino)' : ''} placeholder="Sin asignar aún" activo={paso === 1} objetivo={paso === 1} />
      </div>
      <Boton objetivo={paso === 2}>Incorporar al padrón</Boton>
    </Modal>
  );
}

const escenasJugador = [
  { texto: 'En Padrón de jugadores, tocá Registrar jugador en padrón.', pantalla: <Padron objetivo /> },
  { texto: 'Completá nombre, apellido y DNI. El DNI no se puede repetir: así el sistema evita cargar dos veces a la misma persona.', pantalla: <FormJugador paso={0} /> },
  { texto: 'Si ya sabés en qué equipo juega, elegilo. Si no, dejalo vacío y lo sumás después desde Equipos.', pantalla: <FormJugador paso={1} /> },
  { texto: 'Tocá Incorporar al padrón.', pantalla: <FormJugador paso={2} /> },
  { texto: 'El jugador aparece en el padrón con Sin cuotas, porque todavía no se le cargó ninguna.', pantalla: <Padron conNuevo /> },
];

export const DemoRegistrarJugador = () => <Demo titulo="Registrar un jugador" escenas={escenasJugador} />;

// ─── Cargar un resultado ─────────────────────────────────────────────────────
function Partidos({ objetivo, cargado }) {
  return (
    <Ventana titulo="Carga de partidos y resultados" bajada="Primera Masculino" acciones={<Boton tono="azul">+ Programar</Boton>}>
      {cargado && <Aviso>Resultado y estadísticas guardadas. La tabla de posiciones se recalculó automáticamente.</Aviso>}
      <Tabla
        plantilla="0.5fr 1.5fr 0.6fr 1.3fr 1fr"
        columnas={['Fecha', 'Local', 'Goles', 'Visitante', '']}
        filas={[
          fila('3', <Nombre>Argentinos del Norte</Nombre>, <span className="font-headline text-[15px]">{cargado ? '3 - 1' : '-'}</span>, <Nombre>Defensores</Nombre>,
            cargado ? <span data-objetivo="1" data-clic="0"><Estado tipo="aldia">Finalizado</Estado></span> : <Boton chico tono="azul" objetivo={objetivo}>Cargar resultado</Boton>),
          fila('3', <Nombre>Sportivo Sur</Nombre>, <span className="font-headline text-[15px]">2 - 2</span>, <Nombre>Villa Luján</Nombre>, <Estado tipo="aldia">Finalizado</Estado>),
        ]}
      />
    </Ventana>
  );
}

function FormResultado({ paso }) {
  const jugador = (nombre, goles, objetivo, amarilla) => (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0 text-[11px]">
      <span className="font-title font-bold">{nombre}</span>
      <span className="flex items-center gap-2">
        <span className="text-[9px] text-slate-500 font-bold uppercase">Goles</span>
        <span {...(objetivo ? { 'data-objetivo': '1', 'data-clic': '1' } : {})} className={`w-8 h-6 rounded border text-center leading-6 font-bold ${objetivo ? 'border-[#151f89] ring-2 ring-[#151f89]/25' : 'border-slate-300'}`}>{goles}</span>
        <span className="text-[9px] text-amber-600 font-bold uppercase">Amarillas</span>
        <span className="w-6 h-6 rounded border border-slate-300 text-center leading-6">{amarilla}</span>
      </span>
    </div>
  );
  return (
    <Modal titulo="Cargar resultado" bajada="Argentinos del Norte vs Defensores" fondo={<Partidos />}>
      <div className="grid grid-cols-3 gap-2">
        <Campo label="Goles Argentinos" valor="3" activo={paso === 0} objetivo={paso === 0} />
        <Campo label="Goles Defensores" valor="1" />
        <Campo label="Estado" valor="Finalizado" />
      </div>
      <div>
        <div className="text-[9px] font-title font-bold uppercase text-[#151f89] mb-1">Goles y tarjetas de Argentinos del Norte</div>
        <div className="rounded-lg border border-slate-200 px-2.5">
          {jugador('Pérez, Lucas', paso >= 1 ? 2 : 0, paso === 1, 0)}
          {jugador('Ruiz, Tomás', paso >= 1 ? 1 : 0, false, 1)}
        </div>
      </div>
      <Boton tono="azul" objetivo={paso === 2}>Confirmar y guardar</Boton>
    </Modal>
  );
}

const escenasResultado = [
  { texto: 'En Partidos y resultados, elegí el torneo y tocá Cargar resultado en el partido que se jugó.', pantalla: <Partidos objetivo /> },
  { texto: 'Anotá los goles de cada equipo. El estado ya viene en Finalizado.', pantalla: <FormResultado paso={0} /> },
  { texto: 'Si juega Argentinos del Norte, abajo aparece el plantel: anotá quién hizo los goles y las tarjetas. De los rivales solo va el resultado.', pantalla: <FormResultado paso={1} /> },
  { texto: 'Tocá Confirmar y guardar.', pantalla: <FormResultado paso={2} /> },
  { texto: 'El partido queda Finalizado y la tabla de posiciones y los goleadores se actualizan solos.', pantalla: <Partidos cargado /> },
];

export const DemoResultado = () => <Demo titulo="Cargar un resultado" escenas={escenasResultado} />;

// ─── Anotar un gasto ─────────────────────────────────────────────────────────
function Caja({ objetivo, conGasto }) {
  const filas = [
    fila(<Estado tipo="aldia">Entra</Estado>, <Nombre sub="Pérez, Lucas">Cuota mensual</Nombre>, '07/12', <span className="font-bold text-emerald-700">$20.000</span>),
    fila(<Estado tipo="aldia">Entra</Estado>, <Nombre sub="Rifa de fin de año">Rifa</Nombre>, '05/12', <span className="font-bold text-emerald-700">$64.000</span>),
  ];
  if (conGasto) filas.unshift(fila(
    <Estado tipo="debe">Sale</Estado>, <span data-objetivo="1" data-clic="0"><Nombre sub="Fecha 3 Primera">Arbitraje</Nombre></span>, '08/12', <span className="font-bold text-red-700">$15.000</span>,
  ));
  return (
    <Ventana titulo="Finanzas del club" acciones={<><Boton tono="verde">+ Entra plata</Boton><Boton objetivo={objetivo}>+ Sale plata</Boton></>}>
      <Pestanias activa="Entradas y salidas" items={TABS_FINANZAS} />
      <Tabla plantilla="0.6fr 1.6fr 0.6fr 0.8fr" columnas={['Tipo', 'Motivo y detalle', 'Fecha', 'Monto']} filas={filas} />
    </Ventana>
  );
}

function FormGasto({ paso }) {
  return (
    <Modal titulo="Sale plata" bajada="Entradas y salidas" fondo={<Caja />}>
      <div className="relative">
        <Campo label="Motivo *" valor="Arbitraje" activo={paso === 0} objetivo={paso === 0} />
        {paso === 0 && (
          <div className="absolute z-10 left-0 right-0 top-[52px] bg-white rounded-lg border border-slate-200 shadow-lg text-[11px]">
            {['Arbitraje', 'Alquiler de cancha', 'Pelotas'].map((m, i) => <div key={m} className={`px-2.5 py-1.5 ${i === 0 ? 'bg-indigo-50 font-bold' : ''}`}>{m}</div>)}
          </div>
        )}
      </div>
      <Campo label="Detalle (opcional)" valor="Fecha 3 Primera" />
      <div className="grid grid-cols-3 gap-2">
        <Campo label="Monto ($) *" valor="15000" activo={paso === 1} objetivo={paso === 1} />
        <Campo label="Método" valor="Efectivo" />
        <Campo label="Jugador (opcional)" placeholder="Ninguno" />
      </div>
      <Boton objetivo={paso === 2}>Guardar</Boton>
    </Modal>
  );
}

const escenasGasto = [
  { texto: 'En Finanzas, pestaña Entradas y salidas, tocá Sale plata (o Entra plata si es un ingreso).', pantalla: <Caja objetivo /> },
  { texto: 'Escribí el motivo con tus palabras. El sistema te sugiere los que ya se usaron, para que se escriban siempre igual.', pantalla: <FormGasto paso={0} /> },
  { texto: 'Poné el monto y cómo se pagó. Si tiene que ver con un jugador, podés elegirlo; si no, dejalo vacío.', pantalla: <FormGasto paso={1} /> },
  { texto: 'Tocá Guardar.', pantalla: <FormGasto paso={2} /> },
  { texto: 'El movimiento queda en el libro de caja y suma al balance del mes.', pantalla: <Caja conGasto /> },
];

export const DemoGasto = () => <Demo titulo="Anotar un gasto" escenas={escenasGasto} />;

// ─── Armar los playoffs ──────────────────────────────────────────────────────
function Torneos() {
  return (
    <Ventana titulo="Torneos y ediciones" acciones={<Boton tono="azul">+ Nuevo torneo</Boton>}>
      <Tabla
        plantilla="1.6fr 0.7fr 0.7fr 1.6fr"
        columnas={['Torneo / edición', 'Temporada', 'Estado', 'Acciones']}
        filas={[
          fila(<Nombre>Primera Masculino</Nombre>, '2026', <Estado tipo="aldia">En curso</Estado>,
            <span className="flex gap-1"><Boton chico tono="claro" objetivo>Playoffs</Boton><Boton chico tono="claro">Finalizar</Boton></span>),
          fila(<Nombre>Primera Femenino</Nombre>, '2026', <Estado tipo="aldia">En curso</Estado>,
            <span className="flex gap-1"><Boton chico tono="claro">Playoffs</Boton><Boton chico tono="claro">Finalizar</Boton></span>),
        ]}
      />
    </Ventana>
  );
}

function ArmarCuadro({ paso }) {
  const opcion = (texto, elegida, objetivo) => (
    <span {...(objetivo ? { 'data-objetivo': '1', 'data-clic': '1' } : {})} className={`flex-1 text-center px-2 py-2.5 rounded-lg border text-[11px] font-headline uppercase tracking-wider ${elegida ? 'border-[#151f89] bg-indigo-50 text-[#151f89]' : 'border-slate-200 bg-white text-slate-500'}`}>{texto}</span>
  );
  const ronda = (nombre, valor, objetivo) => (
    <div className="flex items-center justify-between py-1.5 text-[12px]">
      <span className="font-title font-bold">{nombre}</span>
      <span {...(objetivo ? { 'data-objetivo': '1', 'data-clic': '1' } : {})} className={`px-2.5 py-1 rounded-lg border text-[11px] ${objetivo ? 'border-[#151f89] ring-2 ring-[#151f89]/25' : 'border-slate-300'} bg-white`}>{valor}</span>
    </div>
  );
  return (
    <Ventana titulo="Playoffs" bajada="Primera Masculino 2026">
      <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
        <div className="flex gap-2">{opcion('Una copa', true)}{opcion('Copa Oro y Plata', false)}</div>
        <div className="flex gap-2">{opcion('4 equipos', false)}{opcion('8 equipos', true, paso === 0)}{opcion('16 equipos', false)}</div>
        <div className="rounded-lg bg-slate-50 px-3 py-1">
          {ronda('Cuartos de final', 'Partido único')}
          {ronda('Semifinal', 'Ida y vuelta', paso === 1)}
          {ronda('Final', 'Partido único')}
        </div>
        <Boton tono="azul" objetivo={paso === 2} className="w-full">Generar cuadro de playoff (8 equipos)</Boton>
      </div>
    </Ventana>
  );
}

function Cuadro() {
  const cruce = (a, b, marcar) => (
    <div className="bg-white rounded-lg border border-slate-200 text-[11px] overflow-hidden">
      <div {...(marcar ? { 'data-objetivo': '1', 'data-clic': '1' } : {})} className={`px-2 py-1 border-b border-slate-100 font-title font-bold ${marcar ? 'bg-indigo-50 text-[#151f89]' : ''}`}>{a}</div>
      <div className="px-2 py-1 font-title font-bold text-slate-400">{b}</div>
    </div>
  );
  return (
    <Ventana titulo="Playoffs" bajada="Primera Masculino 2026">
      <Aviso>Cuadro de playoff generado con éxito.</Aviso>
      <div className="grid grid-cols-3 gap-4 items-center">
        <div className="space-y-2">{cruce('Argentinos del Norte', '-- Seleccionar --', true)}{cruce('-- Seleccionar --', '-- Seleccionar --')}{cruce('-- Seleccionar --', '-- Seleccionar --')}</div>
        <div className="space-y-6 text-[10px] text-slate-500 text-center font-title"><div className="rounded-lg border border-dashed border-slate-300 py-4">Semifinal<br />ida y vuelta</div><div className="rounded-lg border border-dashed border-slate-300 py-4">Semifinal<br />ida y vuelta</div></div>
        <div className="rounded-lg border border-dashed border-amber-400 bg-amber-50 py-6 text-center text-[11px] font-headline uppercase text-amber-700">Final</div>
      </div>
    </Ventana>
  );
}

const escenasPlayoffs = [
  { texto: 'En Torneos y ediciones, tocá Playoffs en el torneo.', pantalla: <Torneos /> },
  { texto: 'Elegí si hay una sola copa o Copa Oro y Plata, y cuántos equipos clasifican.', pantalla: <ArmarCuadro paso={0} /> },
  { texto: 'Para cada ronda elegí si se juega a un solo partido o ida y vuelta.', pantalla: <ArmarCuadro paso={1} /> },
  { texto: 'Tocá Generar cuadro de playoff.', pantalla: <ArmarCuadro paso={2} /> },
  { texto: 'Se arma el cuadro vacío. En cada cruce elegí los dos equipos; después programás el partido y cargás el resultado como cualquier otro.', pantalla: <Cuadro /> },
];

export const DemoPlayoffs = () => <Demo titulo="Armar los playoffs" escenas={escenasPlayoffs} />;
