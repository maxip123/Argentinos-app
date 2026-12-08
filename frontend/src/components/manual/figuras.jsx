// Figuras fijas del manual: mapa del panel, estados de cuota, roles y ciclo de un torneo.
import React from 'react';
import {
  FaTrophy, FaShieldAlt, FaUsers, FaCalendarAlt, FaChartBar, FaWallet, FaMapMarkerAlt, FaHistory, FaUserShield,
} from 'react-icons/fa';

const MODULOS = [
  { icono: FaTrophy, nombre: 'Torneos y ediciones', para: 'Crear torneos, armar playoffs, finalizarlos y empezar la edición siguiente.' },
  { icono: FaShieldAlt, nombre: 'Equipos y planteles', para: 'Los equipos de cada torneo, quién juega en cada plantel y el cuerpo técnico.' },
  { icono: FaUsers, nombre: 'Padrón de jugadores', para: 'La ficha de cada jugador del club, una sola vez por DNI.' },
  { icono: FaCalendarAlt, nombre: 'Partidos y resultados', para: 'El fixture, los resultados, los goles y las tarjetas.' },
  { icono: FaChartBar, nombre: 'Posiciones y tabla', para: 'La tabla de cada torneo y las correcciones a mano.' },
  { icono: FaWallet, nombre: 'Finanzas y tesorería', para: 'Cuotas y deudas, la plata que entra y sale, y el balance.' },
  { icono: FaMapMarkerAlt, nombre: 'Sedes y canchas', para: 'Las canchas donde se juegan los partidos.' },
  { icono: FaHistory, nombre: 'Historial de torneos', para: 'Los torneos terminados, con su tabla, campeón y goleadores.' },
  { icono: FaUserShield, nombre: 'Usuarios y accesos', para: 'Quién entra al panel y qué puede hacer. Solo lo ve el Superadmin.' },
];

export function MapaPanel() {
  return (
    <ul className="my-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 border-t border-[#c6c5d4]">
      {MODULOS.map(({ icono: Icono, nombre, para }) => (
        <li key={nombre} className="flex gap-3 py-3 border-b border-[#c6c5d4]">
          <Icono className="mt-1 shrink-0 text-[#151f89]" aria-hidden="true" />
          <div>
            <div className="font-title font-bold text-[17px] text-[#1b1b21]">{nombre}</div>
            <div className="text-[15px] text-[#454652] leading-snug">{para}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const ESTADOS = [
  { etiqueta: 'Al día', clase: 'bg-emerald-50 text-emerald-700 border-emerald-200', que: 'Tiene cuotas o deudas cargadas y ninguna está vencida sin pagar. Puede tener algo por vencer.' },
  { etiqueta: 'Debe', clase: 'bg-red-50 text-red-700 border-red-200', que: 'Tiene al menos una deuda vencida. Al lado dice cuánto debe y cuántas deudas son.' },
  { etiqueta: 'Sin cuotas', clase: 'bg-sky-50 text-sky-700 border-sky-200', que: 'Nunca se le cargó nada. No quiere decir que pagó: falta cargarle la cuota.' },
  { etiqueta: 'Inactivo', clase: 'bg-slate-100 text-slate-500 border-slate-200', que: 'Está dado de baja. No se le cargan cuotas de los meses siguientes a la baja.' },
];

export function EstadosCuota() {
  return (
    <dl className="my-6 space-y-3">
      {ESTADOS.map((e) => (
        <div key={e.etiqueta} className="grid grid-cols-[110px_1fr] gap-4 items-baseline">
          <dt><span className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-bold ${e.clase}`}>{e.etiqueta}</span></dt>
          <dd className="text-[15px] text-[#454652] leading-snug">{e.que}</dd>
        </div>
      ))}
    </dl>
  );
}

const ROLES = [
  { rol: 'Superadmin', puede: 'Todo, incluida la gestión de usuarios.' },
  { rol: 'Administrador', puede: 'Todo menos usuarios. Ve domicilio y obra social, y puede anular pagos y movimientos.' },
  { rol: 'Tesorero', puede: 'Finanzas: cargar deudas, cobrar y anotar entradas y salidas. No puede anular.' },
  { rol: 'Delegado', puede: 'Equipos, planteles, cuerpo técnico, jugadores, partidos y resultados.' },
  { rol: 'Director técnico', puede: 'Cargar y editar jugadores del padrón.' },
  { rol: 'Visor', puede: 'Solo mirar.' },
];

export function Roles() {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <caption className="sr-only">Qué puede hacer cada rol</caption>
        <thead>
          <tr className="border-b-2 border-[#1b1b21]">
            <th scope="col" className="py-2 pr-4 font-title font-bold">Rol</th>
            <th scope="col" className="py-2 font-title font-bold">Qué puede hacer</th>
          </tr>
        </thead>
        <tbody>
          {ROLES.map((r) => (
            <tr key={r.rol} className="border-b border-[#c6c5d4] align-top">
              <th scope="row" className="py-2.5 pr-4 font-semibold whitespace-nowrap">{r.rol}</th>
              <td className="py-2.5 text-[#454652]">{r.puede}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ETAPAS = [
  ['Crear el torneo', 'En Torneos y ediciones.'],
  ['Cargar los equipos', 'Los del club y los rivales, con su zona si hay zonas.'],
  ['Armar los planteles', 'Solo los equipos del club llevan jugadores.'],
  ['Jugar la fase regular', 'Programar partidos y cargar resultados. La tabla se arma sola.'],
  ['Playoffs, si hay', 'Generar el cuadro y cargar los cruces.'],
  ['Finalizar y archivar', 'Queda guardado en el Historial con su campeón.'],
  ['Nueva edición', 'El mismo torneo arranca de cero, con los mismos equipos y planteles.'],
];

export function CicloTorneo() {
  return (
    <ol className="my-6 relative border-l-2 border-[#151f89] ml-3">
      {ETAPAS.map(([titulo, detalle], i) => (
        <li key={titulo} className="relative pl-7 pb-5 last:pb-0">
          <span className="absolute -left-[13px] top-0 w-6 h-6 rounded-full bg-[#151f89] text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
          <div className="font-title font-bold text-[17px] leading-tight">{titulo}</div>
          <div className="text-[15px] text-[#454652]">{detalle}</div>
        </li>
      ))}
    </ol>
  );
}
