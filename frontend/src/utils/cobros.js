// Cobros y deudas por concepto: constantes y formatos compartidos por Finanzas y la planilla por equipo.

export const METODOS_PAGO = ['Efectivo', 'Transferencia', 'MercadoPago', 'Débito', 'Crédito', 'Otro', 'Canje'];

export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function formatearMonto(n) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency', currency: 'ARS', minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(Number(n) || 0);
}

// "Noviembre 2026" para conceptos mensuales; si no, la descripción
export const etiquetaPeriodo = (cargo) =>
  cargo.periodo_mes ? `${MESES[cargo.periodo_mes - 1]} ${cargo.periodo_anio}` : cargo.descripcion || '';

// Concepto + período, para títulos y columnas de la planilla
export const tituloDeuda = (cargo) => [cargo.concepto, etiquetaPeriodo(cargo)].filter(Boolean).join(' · ');

// Estados de una deuda (los calcula el backend)
export const COLOR_ESTADO_DEUDA = {
  Vencida: 'bg-red-50 text-red-700 border border-red-200',
  Parcial: 'bg-amber-50 text-amber-700 border border-amber-200',
  Pendiente: 'bg-slate-100 text-slate-700 border border-slate-200',
  Pagada: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'No corresponde': 'bg-slate-50 text-slate-400 border border-slate-200',
};

// Monto escrito por la persona: acepta "20000", "20000,50" o "20000.50"; null si no es un monto válido.
// No acepta separador de miles ("20.000"), igual que el backend.
export function leerMonto(texto) {
  const limpio = String(texto ?? '').trim().replace(',', '.');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(limpio)) return null;
  const n = Number(limpio);
  return n > 0 ? limpio : null;
}

// Vencimiento sugerido para un concepto mensual: el día 10 de ese mes
export const vencimientoSugerido = (mes, anio) => `${anio}-${String(mes).padStart(2, '0')}-10`;

// Vencimiento propuesto para una deuda que no es mensual: 10 días desde hoy ('YYYY-MM-DD' en hora del club)
export const vencimientoNoMensual = (hoy) => {
  const [a, m, d] = hoy.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + 10)).toISOString().slice(0, 10);
};

export const nombreJugador = (j) => [j.apellido, j.nombre].filter(Boolean).join(', ');

// Resumen de una línea para los listados de jugadores y planteles
const VERDE = 'bg-emerald-50 text-emerald-700 border border-emerald-200';
export function resumenDeudaJugador(j) {
  if (j.es_inactivo || j.estado_cuota === 'Inactivo') {
    return { badge: 'Inactivo', badgeColor: 'bg-slate-100 text-slate-500', texto: 'Socio inactivo', color: 'text-slate-400' };
  }
  const vencida = Number(j.deuda_vencida) || 0;
  const total = Number(j.deuda_total) || 0;
  if (vencida > 0) {
    const cuantas = Number(j.deudas_vencidas) || 0;
    return {
      badge: 'Debe', badgeColor: 'bg-red-50 text-red-700 border border-red-200',
      texto: `Debe ${formatearMonto(vencida)} vencido${cuantas ? ` (${cuantas})` : ''}`, color: 'text-red-600',
    };
  }
  if (j.estado_cuota === 'Sin cuotas') {
    return { badge: 'Sin cuotas', badgeColor: 'bg-sky-50 text-sky-700 border border-sky-200', texto: 'Nunca se le cargó una cuota', color: 'text-sky-700' };
  }
  if (total > 0) return { badge: 'Al día', badgeColor: VERDE, texto: `${formatearMonto(total)} por vencer`, color: 'text-slate-600' };
  return { badge: 'Al día', badgeColor: VERDE, texto: 'Sin deudas', color: 'text-emerald-700' };
}

// ─── Estado de una deuda en palabras ─────────────────────────────────────────
// 'YYYY-MM-DD' (o ISO) -> días desde el 1/1/1970, sin zona horaria
const diaDe = (f) => {
  const [a, m, d] = String(f).slice(0, 10).split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86400000;
};
const ddmm = (f) => String(f).slice(0, 10).split('-').reverse().slice(0, 2).join('/');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Estado de una deuda para mostrar: { texto, clase, orden }.
 * orden: 0 vencida (también la pagada en parte y vencida), 1 pagada en parte o por vencer, 2 pagada, 3 no corresponde.
 * hoy: 'YYYY-MM-DD' en hora del club (fechaClub()).
 */
export function estadoDeuda(cargo, hoy) {
  if (cargo.no_corresponde) return { texto: 'No corresponde', clase: COLOR_ESTADO_DEUDA['No corresponde'], orden: 3 };
  const saldo = Number(cargo.saldo) || 0;
  const pagado = Number(cargo.pagado) || 0;
  if (saldo <= 0) {
    const pagos = (cargo.pagos || []).filter((p) => p.activo).map((p) => String(p.fecha_pago).slice(0, 10)).sort();
    const ultimo = pagos[pagos.length - 1];
    const canje = cargo.tiene_canje ? ' (canje)' : '';
    return { texto: ultimo ? `Pagada${canje} el ${ddmm(ultimo)}` : `Pagada${canje}`, clase: COLOR_ESTADO_DEUDA.Pagada, orden: 2 };
  }
  const dias = diaDe(cargo.fecha_vencimiento) - diaDe(hoy);
  const vencida = dias < 0;
  if (pagado > 0) {
    return {
      texto: `Pagada en parte: faltan ${formatearMonto(saldo)}${vencida ? ' · vencida' : ''}`,
      clase: vencida ? COLOR_ESTADO_DEUDA.Vencida : COLOR_ESTADO_DEUDA.Parcial,
      orden: vencida ? 0 : 1,
    };
  }
  if (vencida) return { texto: `Vencida hace ${plural(-dias, 'día', 'días')}`, clase: COLOR_ESTADO_DEUDA.Vencida, orden: 0 };
  let texto;
  if (dias === 0) texto = 'Vence hoy';
  else if (dias === 1) texto = 'Vence mañana';
  else if (dias <= 30) texto = `Vence en ${dias} días`;
  else texto = `Vence el ${ddmm(cargo.fecha_vencimiento)}`;
  return { texto, clase: COLOR_ESTADO_DEUDA.Pendiente, orden: 1 };
}

// ─── Balance anual descargable (CSV que abre Excel) ──────────────────────────
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const numeroCsv = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ',');
const textoCsv = (t) => (/[;"\n]/.test(t) ? `"${String(t).replace(/"/g, '""')}"` : String(t));
const sumar = (arr) => arr.reduce((a, b) => a + (Number(b) || 0), 0);

export function balanceACsv(balance) {
  const linea = (tipo, motivo, valores, total) =>
    [tipo, textoCsv(motivo), ...valores.map(numeroCsv), numeroCsv(total)].join(';');
  const t = balance.totales;
  return [
    ['Tipo', 'Motivo', ...MESES_CORTOS, 'Total'].join(';'),
    ...balance.filas.map((f) => linea(f.tipo === 'INGRESO' ? 'Entrada' : 'Salida', f.categoria, f.meses, f.total)),
    linea('Total entradas', '', t.ingresos, sumar(t.ingresos)),
    linea('Total salidas', '', t.egresos, sumar(t.egresos)),
    linea('Saldo del mes', '', t.saldo, sumar(t.saldo)),
    linea('Acumulado', '', t.acumulado, t.acumulado[11] ?? 0),
  ].join('\n');
}
