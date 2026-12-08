import React, { useEffect, useRef, useState } from 'react';
import { FaSearch, FaTimes } from 'react-icons/fa';
import api from '../../../api/axios';
import { nombreJugador } from '../../../utils/cobros';

/**
 * Buscador de un jugador del club por nombre o DNI.
 * valor: { id_jugador, etiqueta } | null. onChange recibe el mismo formato (o null al quitarlo).
 */
export default function BuscadorJugador({ valor, onChange, placeholder = 'Buscar jugador por nombre o DNI...', className = '' }) {
  const [texto, setTexto] = useState('');
  const [opciones, setOpciones] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const temporizador = useRef(null);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const buscar = (q) => {
    setTexto(q);
    clearTimeout(temporizador.current);
    if (q.trim().length < 2) {
      setOpciones([]);
      setAbierto(false);
      return;
    }
    temporizador.current = setTimeout(async () => {
      try {
        const res = await api.get(`/jugadores?solo_club=true&q=${encodeURIComponent(q.trim())}`);
        setOpciones((res.data.data || []).slice(0, 8));
        setAbierto(true);
      } catch {
        setOpciones([]);
      }
    }, 300);
  };

  if (valor) {
    return (
      <div className={`flex items-center justify-between gap-2 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 text-xs ${className}`}>
        <span className="font-title font-bold text-[#151f89] truncate">{valor.etiqueta}</span>
        <button type="button" onClick={() => onChange(null)} className="text-slate-500 hover:text-slate-800 shrink-0" aria-label="Quitar jugador">
          <FaTimes />
        </button>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <FaSearch className="absolute left-3 top-3 text-slate-400 text-xs" />
      <input
        type="text"
        value={texto}
        onChange={(e) => buscar(e.target.value)}
        onFocus={() => opciones.length && setAbierto(true)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30"
      />
      {abierto && (
        <ul className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">
          {opciones.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-400">No se encontraron jugadores.</li>
          ) : opciones.map((j) => (
            <li key={j.id_jugador}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange({ id_jugador: Number(j.id_jugador), etiqueta: nombreJugador(j) });
                  setTexto('');
                  setOpciones([]);
                  setAbierto(false);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50"
              >
                <span className="font-bold text-slate-900">{nombreJugador(j)}</span>
                {j.dni && <span className="text-slate-400 font-mono ml-2">DNI {j.dni}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
