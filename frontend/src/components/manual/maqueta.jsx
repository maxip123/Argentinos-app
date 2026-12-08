// Piezas para dibujar versiones simplificadas de las pantallas del panel dentro de las animaciones
// del manual. Los datos son inventados. `objetivo` marca dónde va el cursor y `clic` si ahí se toca.
import React from 'react';

const marcar = (objetivo, clic) => (objetivo ? { 'data-objetivo': '1', 'data-clic': clic ? '1' : '0' } : {});

export function Ventana({ titulo, bajada, children, acciones }) {
  return (
    <div className="w-[600px] h-[380px] bg-[#f5f2fc] font-body text-[#1b1b21] overflow-hidden">
      <div className="h-[64px] px-5 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-800 to-[#1e1b4b] text-white">
        <div>
          <div className="font-headline text-[19px] tracking-wide uppercase leading-none">{titulo}</div>
          {bajada && <div className="text-[10px] text-slate-300 mt-1">{bajada}</div>}
        </div>
        <div className="flex gap-2">{acciones}</div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

const TONOS = {
  rojo: 'bg-[#991b1b] text-white',
  azul: 'bg-[#151f89] text-white',
  verde: 'bg-emerald-600 text-white',
  claro: 'bg-white text-slate-700 border border-slate-300',
  gris: 'bg-slate-100 text-slate-600',
};

export function Boton({ children, tono = 'rojo', objetivo, clic = true, chico, className = '' }) {
  return (
    <span
      {...marcar(objetivo, clic)}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-headline uppercase tracking-wider whitespace-nowrap ${chico ? 'text-[9px] px-2.5 py-1' : 'text-[11px] px-3.5 py-2'} ${TONOS[tono]} ${objetivo ? 'ring-2 ring-offset-1 ring-[#a7aeff]' : ''} ${className}`}
    >
      {children}
    </span>
  );
}

export function Campo({ label, valor, placeholder, activo, objetivo, clic = true, ancho = '' }) {
  return (
    <div className={ancho}>
      <div className="text-[9px] font-title font-bold uppercase text-slate-600 mb-1">{label}</div>
      <div
        {...marcar(objetivo, clic)}
        className={`h-8 px-2.5 rounded-lg border bg-white text-[12px] flex items-center ${activo ? 'border-[#151f89] ring-2 ring-[#151f89]/25' : 'border-slate-300'}`}
      >
        {valor ? <span className="truncate">{valor}</span> : <span className="text-slate-400 truncate">{placeholder}</span>}
        {activo && <span className="manual-caret ml-0.5 w-px h-4 bg-[#151f89]" />}
      </div>
    </div>
  );
}

export function Modal({ titulo, bajada, children, fondo }) {
  return (
    <div className="relative w-[600px] h-[380px] overflow-hidden">
      <div className="absolute inset-0">{fondo}</div>
      <div className="absolute inset-0 bg-slate-950/55" />
      <div className="absolute left-1/2 top-4 -translate-x-1/2 w-[440px] bg-white rounded-xl shadow-2xl overflow-hidden">
        <div className="px-4 py-2.5 bg-[#151f89] text-white">
          {bajada && <div className="text-[9px] text-indigo-200">{bajada}</div>}
          <div className="font-headline uppercase tracking-wide text-[15px]">{titulo}</div>
        </div>
        <div className="p-4 space-y-3">{children}</div>
      </div>
    </div>
  );
}

const ESTADOS = {
  debe: 'bg-red-50 text-red-700 border-red-200',
  aldia: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  sin: 'bg-sky-50 text-sky-700 border-sky-200',
  baja: 'bg-slate-100 text-slate-500 border-slate-200',
  pagada: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  vencida: 'bg-red-50 text-red-700 border-red-200',
  pendiente: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function Estado({ tipo, children }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-wide ${ESTADOS[tipo]}`}>
      {children}
    </span>
  );
}

export function Tabla({ columnas, filas, plantilla }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="grid px-3 py-2 bg-slate-50 border-b border-slate-200 text-[9px] font-headline uppercase tracking-wider text-slate-500" style={{ gridTemplateColumns: plantilla }}>
        {columnas.map((c) => <span key={c}>{c}</span>)}
      </div>
      {filas.map((celdas, i) => (
        <div key={i} className="grid px-3 py-2.5 items-center border-b last:border-0 border-slate-100 text-[12px]" style={{ gridTemplateColumns: plantilla }}>
          {celdas.map((c, j) => <span key={j} className="min-w-0">{c}</span>)}
        </div>
      ))}
    </div>
  );
}

export function Aviso({ children }) {
  return (
    <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
      {children}
    </div>
  );
}

export function Pestanias({ activa, items }) {
  return (
    <div className="flex gap-1 mb-3 bg-white rounded-xl p-1 border border-slate-200 w-fit">
      {items.map((t) => (
        <span key={t} className={`px-3 py-1.5 rounded-lg text-[10px] font-headline uppercase tracking-wider ${t === activa ? 'bg-[#151f89] text-white' : 'text-slate-500'}`}>{t}</span>
      ))}
    </div>
  );
}

export function Nombre({ children, sub }) {
  return (
    <span className="block">
      <span className="font-title font-bold text-[13px] block leading-tight">{children}</span>
      {sub && <span className="text-[10px] text-slate-500">{sub}</span>}
    </span>
  );
}
