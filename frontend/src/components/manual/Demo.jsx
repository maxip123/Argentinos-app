import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FaPlay, FaPause, FaChevronLeft, FaChevronRight } from 'react-icons/fa';

// Tamaño de diseño de las maquetas: se dibujan a este tamaño y se escalan al ancho disponible,
// así el texto y el cursor quedan en el mismo lugar en el celular y en la compu.
const ANCHO = 600;
const ALTO = 380;
const MS_POR_PASO = 3200;
const MS_CURSOR = 750;

const prefiereSinMovimiento = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Cursor({ x, y, clic, sinMovimiento }) {
  return (
    <div
      aria-hidden="true"
      className="absolute pointer-events-none z-20"
      style={{
        left: x,
        top: y,
        transition: sinMovimiento ? 'none' : `left ${MS_CURSOR}ms cubic-bezier(.45,.05,.3,1), top ${MS_CURSOR}ms cubic-bezier(.45,.05,.3,1)`,
      }}
    >
      {clic && <span key={clic} className="manual-clic absolute -left-4 -top-4 w-8 h-8 rounded-full border-2 border-[#151f89]" />}
      <svg width="22" height="26" viewBox="0 0 22 26" className="drop-shadow-[0_2px_3px_rgba(0,0,0,.35)]">
        <path d="M2 2 L2 21 L7.5 16 L11 24 L14.5 22.5 L11 15 L18.5 15 Z" fill="#fff" stroke="#1b1b21" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/**
 * Reproductor de un "video" hecho con maquetas de la pantalla real.
 * Cada escena es { texto, pantalla }; dentro de la pantalla, el elemento con data-objetivo
 * es donde va el cursor (y data-clic="1" marca que ahí se toca).
 */
export default function Demo({ titulo, escenas }) {
  const [paso, setPaso] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [escala, setEscala] = useState(1);
  const [cursor, setCursor] = useState({ x: ANCHO / 2, y: ALTO + 30, clic: 0 });
  const [sinMovimiento] = useState(prefiereSinMovimiento);
  const marco = useRef(null);
  const lienzo = useRef(null);
  // Si la persona la pausa o elige un paso, no se vuelve a reproducir sola
  const manual = useRef(false);

  // Escalar el lienzo al ancho del contenedor
  useLayoutEffect(() => {
    const el = marco.current;
    if (!el) return undefined;
    const medir = () => setEscala(el.clientWidth / ANCHO);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Se reproduce sola mientras está en pantalla (salvo que la persona prefiera sin movimiento
  // o la haya manejado a mano) y se pausa al salir
  useEffect(() => {
    const el = marco.current;
    if (!el || sinMovimiento) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setReproduciendo(false);
      else if (!manual.current) setReproduciendo(true);
    }, { threshold: 0.55 });
    io.observe(el);
    return () => io.disconnect();
  }, [sinMovimiento]);

  // Llevar el cursor al objetivo de la escena
  useLayoutEffect(() => {
    const objetivo = lienzo.current?.querySelector('[data-objetivo]');
    if (!objetivo) return undefined;
    const base = lienzo.current.getBoundingClientRect();
    const r = objetivo.getBoundingClientRect();
    const x = (r.left - base.left + r.width * 0.55) / escala;
    const y = (r.top - base.top + r.height * 0.6) / escala;
    setCursor((c) => ({ ...c, x, y }));
    if (objetivo.dataset.clic !== '1') return undefined;
    const t = setTimeout(() => setCursor((c) => ({ ...c, clic: c.clic + 1 })), sinMovimiento ? 0 : MS_CURSOR);
    return () => clearTimeout(t);
  }, [paso, escala, sinMovimiento]);

  // Avance automático, con una pausa más larga en el último paso antes de volver a empezar
  useEffect(() => {
    if (!reproduciendo) return undefined;
    const ultimo = paso === escenas.length - 1;
    const t = setTimeout(() => setPaso((p) => (p + 1) % escenas.length), ultimo ? MS_POR_PASO + 1600 : MS_POR_PASO);
    return () => clearTimeout(t);
  }, [reproduciendo, paso, escenas.length]);

  const ir = useCallback((n) => {
    manual.current = true;
    setReproduciendo(false);
    setPaso((n + escenas.length) % escenas.length);
  }, [escenas.length]);

  const escena = escenas[paso];

  return (
    <figure className="my-6 rounded-2xl bg-[#e9e7f0] p-2 sm:p-3">
      <div
        ref={marco}
        className="relative w-full overflow-hidden rounded-xl bg-[#f5f2fc] ring-1 ring-black/5"
        style={{ height: ALTO * escala }}
      >
        <div
          ref={lienzo}
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})` }}
          aria-hidden="true"
        >
          <div key={paso} className={sinMovimiento ? '' : 'manual-escena'}>
            {escena.pantalla}
          </div>
          <Cursor x={cursor.x} y={cursor.y} clic={cursor.clic} sinMovimiento={sinMovimiento} />
        </div>
      </div>

      <figcaption className="px-1 pt-3 pb-1">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => { manual.current = true; setReproduciendo((r) => !r); }}
            className="shrink-0 w-10 h-10 rounded-full bg-[#151f89] text-white flex items-center justify-center hover:bg-[#0e1666] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#151f89]"
            aria-label={reproduciendo ? `Pausar: ${titulo}` : `Reproducir: ${titulo}`}
          >
            {reproduciendo ? <FaPause className="text-xs" /> : <FaPlay className="text-xs ml-0.5" />}
          </button>
          <p className="flex-1 min-h-10 text-[15px] leading-snug text-[#1b1b21] pt-0.5" aria-live="polite">
            <span className="font-title font-bold text-[#151f89] mr-1.5">Paso {paso + 1} de {escenas.length}.</span>
            {escena.texto}
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button" onClick={() => ir(paso - 1)}
            className="w-8 h-8 rounded-full text-[#454652] hover:bg-white flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#151f89]"
            aria-label="Paso anterior"
          >
            <FaChevronLeft className="text-xs" />
          </button>
          <div className="flex-1 flex gap-1.5">
            {escenas.map((e, i) => (
              <button
                key={i}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ir al paso ${i + 1}`}
                aria-current={i === paso ? 'step' : undefined}
                className="group flex-1 py-2 focus-visible:outline-2 focus-visible:outline-[#151f89] rounded"
              >
                <span className={`block h-1.5 rounded-full transition-colors ${i <= paso ? 'bg-[#151f89]' : 'bg-[#c6c5d4] group-hover:bg-[#a7aeff]'}`} />
              </button>
            ))}
          </div>
          <button
            type="button" onClick={() => ir(paso + 1)}
            className="w-8 h-8 rounded-full text-[#454652] hover:bg-white flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#151f89]"
            aria-label="Paso siguiente"
          >
            <FaChevronRight className="text-xs" />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
