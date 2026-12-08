import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../api/axios';
import { useAuthStore } from '../../stores/authStore';
import Paginacion from '../ui/Paginacion';
import usePaginacion from '../../hooks/usePaginacion';
import { formatFecha, fechaClub, mediodiaClub } from '../../utils/fechas';
import EstadoCuentaModal from './cobros/EstadoCuentaModal';
import CargarDeudaModal from './cobros/CargarDeudaModal';
import PlanillaEquipo from './cobros/PlanillaEquipo';
import BuscadorJugador from './cobros/BuscadorJugador';
import { formatearMonto, nombreJugador, estadoDeuda, tituloDeuda, resumenDeudaJugador, balanceACsv } from '../../utils/cobros';
import {
  FaMoneyBillWave,
  FaArrowDown,
  FaArrowUp,
  FaCheckCircle,
  FaExclamationCircle,
  FaClock,
  FaUserSlash,
  FaPlus,
  FaTimes,
  FaTrash,
  FaEdit,
  FaSyncAlt,
  FaChartLine,
  FaFilter,
  FaCoins,
  FaReceipt,
  FaTag,
  FaSearch,
  FaRegFileAlt,
} from 'react-icons/fa';

/* ─── helpers ──────────────────────────────────────────────────────────────── */
const MESES = [
  '', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const ESTADO_CONFIG = {
  'Al dia':   { label: 'Al día',            color: 'bg-emerald-50 text-emerald-700 border border-emerald-200', icon: FaCheckCircle },
  'Pendiente':{ label: 'Con deuda vencida', color: 'bg-amber-50 text-amber-700 border border-amber-200',     icon: FaClock },
  'Sin cuotas':{ label: 'Sin cuotas cargadas', color: 'bg-sky-50 text-sky-700 border border-sky-200',        icon: FaRegFileAlt },
  'Inactivo': { label: 'Inactivo',          color: 'bg-slate-100 text-slate-500 border border-slate-200',    icon: FaUserSlash },
};

function EstadoBadge({ estado }) {
  const cfg = ESTADO_CONFIG[estado] || ESTADO_CONFIG['Al dia'];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${cfg.color}`}>
      <Icon className="text-[10px]" />
      {cfg.label}
    </span>
  );
}

function formatMoney(n) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 }).format(n || 0);
}

const FILTRO_ANULADOS = 'ANULADOS';

/* ─── Modal de Anulación de Movimiento ───────────────────────────────────────── */
function ModalAnularMovimiento({ movimiento, onClose, onSuccess }) {
  const [motivo, setMotivo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const esCobroCuota = Boolean(movimiento.id_pago);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!motivo.trim()) { setError('Indicá el motivo de la anulación.'); return; }
    setCargando(true);
    setError('');
    try {
      const res = await api.post(`/gastos/${movimiento.id_gasto}/anular`, { motivo: motivo.trim() });
      onSuccess(res.data.mensaje);
      onClose();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al anular el movimiento.');
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-gradient-to-r from-[#991b1b] to-[#7f1d1d] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-widest text-red-200 font-bold">Caja y Tesorería</span>
            <h3 className="font-headline text-lg sm:text-xl uppercase tracking-wide">
              {esCobroCuota ? 'Anular Cobro' : 'Anular Movimiento'}
            </h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl border border-red-200 flex items-center gap-2">
              <FaExclamationCircle className="shrink-0" /> {error}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm">
            <strong className="block text-slate-900 break-words">{movimiento.concepto}</strong>
            <span className="text-xs text-slate-500 font-mono">
              {formatFecha(movimiento.fecha_gasto)} · {formatMoney(movimiento.monto)}
            </span>
          </div>

          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
            <FaExclamationCircle className="text-amber-700 mt-0.5 shrink-0" />
            <div>
              {esCobroCuota
                ? 'Se anula también el pago: la deuda del jugador vuelve a tener ese saldo pendiente.'
                : 'El movimiento deja de contar en los balances, pero queda registrado como anulado.'}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Motivo *</label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={motivo}
              onChange={e => setMotivo(e.target.value)}
              placeholder="Ej: se cargó al socio equivocado"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30 focus:border-[#991b1b]"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit" disabled={cargando}
              className="flex-1 bg-[#991b1b] hover:bg-[#7f1d1d] disabled:opacity-60 text-white py-2.5 rounded-xl font-headline uppercase text-xs tracking-wider transition-colors shadow-sm"
            >
              {cargando ? 'Anulando...' : 'Confirmar Anulación'}
            </button>
            <button
              type="button" onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-title font-bold text-xs text-slate-600 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* De dónde viene un movimiento: del cobro de una deuda o cargado a mano */
function OrigenMovimiento({ movimiento }) {
  const cobro = movimiento.es_cobro || Boolean(movimiento.id_pago);
  return (
    <span className={`inline-block ml-1.5 px-2 py-0.5 rounded text-[10px] font-title font-bold uppercase ${
      cobro ? 'bg-blue-50 text-[#151f89] border border-blue-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
    }`}>
      {cobro ? 'Cobro' : 'Manual'}
    </span>
  );
}

/* ─── Balance del año: motivos por mes, como el Excel ─────────────────────── */
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const celdaMonto = (n) => (Number(n) ? formatearMonto(n) : <span className="text-slate-300">—</span>);

function descargarBalance(balance) {
  // BOM para que Excel lea bien los acentos
  const blob = new Blob(['\ufeff' + balanceACsv(balance)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `balance-${balance.anio}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function TablaBalance({ balance }) {
  const ingresos = balance.filas.filter((f) => f.tipo === 'INGRESO');
  const egresos = balance.filas.filter((f) => f.tipo === 'EGRESO');
  const t = balance.totales;
  const suma = (arr) => arr.reduce((a, b) => a + (Number(b) || 0), 0);
  const primera = 'sticky left-0 z-10 bg-white p-2.5 text-left font-title font-bold text-slate-800 min-w-[150px] max-w-[200px] truncate border-r border-slate-100';
  const celda = 'p-2.5 text-right font-mono whitespace-nowrap';
  const fila = (f) => (
    <tr key={`${f.tipo}-${f.categoria}`} className="border-b border-slate-50">
      <td className={primera} title={f.categoria}>
        <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${f.tipo === 'INGRESO' ? 'bg-emerald-500' : 'bg-red-500'}`} />
        {f.categoria}
      </td>
      {f.meses.map((v, i) => <td key={i} className={celda}>{celdaMonto(v)}</td>)}
      <td className={`${celda} font-bold`}>{formatearMonto(f.total)}</td>
    </tr>
  );
  const pie = (titulo, valores, total, color) => (
    <tr className="border-t border-slate-200 bg-slate-50">
      <td className={`${primera} bg-slate-50 uppercase text-[11px]`}>{titulo}</td>
      {valores.map((v, i) => <td key={i} className={`${celda} font-bold ${color(v)}`}>{formatearMonto(v)}</td>)}
      <td className={`${celda} font-bold ${color(total)}`}>{formatearMonto(total)}</td>
    </tr>
  );
  const signo = (v) => (Number(v) < 0 ? 'text-red-700' : 'text-slate-900');
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 font-headline text-[11px] text-slate-500 uppercase tracking-wider">
            <th className={`${primera} bg-slate-50 font-headline text-slate-500`}>Motivo</th>
            {MESES_CORTOS.map((m) => <th key={m} className="p-2.5 text-right">{m}</th>)}
            <th className="p-2.5 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {ingresos.length > 0 && (
            <tr><td colSpan={14} className="sticky left-0 bg-emerald-50/60 p-2 font-headline text-[11px] uppercase tracking-wider text-emerald-800">Entra</td></tr>
          )}
          {ingresos.map(fila)}
          {egresos.length > 0 && (
            <tr><td colSpan={14} className="sticky left-0 bg-red-50/60 p-2 font-headline text-[11px] uppercase tracking-wider text-red-800">Sale</td></tr>
          )}
          {egresos.map(fila)}
        </tbody>
        <tfoot>
          {pie('Total entra', t.ingresos, suma(t.ingresos), () => 'text-emerald-700')}
          {pie('Total sale', t.egresos, suma(t.egresos), () => 'text-red-700')}
          {pie('Saldo del mes', t.saldo, suma(t.saldo), signo)}
          {pie('Acumulado', t.acumulado, t.acumulado[11] ?? 0, signo)}
        </tfoot>
      </table>
    </div>
  );
}

/* Quién, cuándo y por qué se anuló un movimiento */
function DetalleAnulacion({ movimiento }) {
  return (
    <p className="text-[11px] text-red-700 font-medium mt-1 break-words">
      Anulado{movimiento.fecha_anulacion ? ` el ${formatFecha(movimiento.fecha_anulacion)}` : ''}
      {movimiento.anulado_por_nombre ? ` por ${movimiento.anulado_por_nombre}` : ''}
      : {movimiento.motivo_anulacion || 'sin motivo registrado'}
    </p>
  );
}

/* ─── Modal de Movimiento de Caja (entra o sale plata) ───────────────────────── */
// Motivo libre (con sugerencias de los ya usados), detalle opcional y jugador opcional.
// Si es una entrada de un jugador que debe algo, se muestran sus deudas para cobrarlas con el botón Cobrar.
function ModalMovimiento({ movimiento, tipoInicial = 'INGRESO', onClose, onSuccess, onCobrarDeuda }) {
  const isEdit = !!movimiento?.id_gasto;
  const [tipo, setTipo] = useState(movimiento?.tipo || tipoInicial);
  const [form, setForm] = useState({
    categoria: movimiento?.categoria || '',
    concepto: movimiento && movimiento.concepto !== movimiento.categoria ? movimiento.concepto : '',
    monto: movimiento?.monto || '',
    fecha_gasto: fechaClub(movimiento?.fecha_gasto || new Date()),
    metodo_pago: movimiento?.metodo_pago || 'Efectivo',
  });
  const [jugador, setJugador] = useState(
    movimiento?.id_jugador ? { id_jugador: Number(movimiento.id_jugador), etiqueta: movimiento.nombre_jugador } : null
  );
  const [sugerencias, setSugerencias] = useState([]);
  const [cuenta, setCuenta] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    api.get(`/gastos/categorias?tipo=${tipo}`)
      .then((res) => vigente && setSugerencias((res.data.data || []).map((c) => c.categoria)))
      .catch(() => {});
    return () => { vigente = false; };
  }, [tipo]);

  // Deudas pendientes del jugador elegido (solo para entradas)
  useEffect(() => {
    let vigente = true;
    if (!jugador || tipo !== 'INGRESO') { setCuenta(null); return undefined; }
    api.get(`/cobros/jugadores/${jugador.id_jugador}/estado-cuenta`)
      .then((res) => vigente && setCuenta(res.data.data))
      .catch(() => vigente && setCuenta(null));
    return () => { vigente = false; };
  }, [jugador, tipo]);

  const pendientes = (cuenta?.cargos || [])
    .filter((c) => !c.no_corresponde && Number(c.saldo) > 0)
    .map((c) => ({ ...c, est: estadoDeuda(c, fechaClub()) }))
    .sort((a, b) => a.est.orden - b.est.orden);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.categoria.trim()) { setError('Escribí el motivo.'); return; }
    if (!form.monto) { setError('Escribí el monto.'); return; }
    setCargando(true);
    setError('');
    try {
      const payload = {
        tipo,
        categoria: form.categoria.trim(),
        concepto: form.concepto.trim() || null,
        monto: form.monto,
        fecha_gasto: mediodiaClub(form.fecha_gasto),
        metodo_pago: form.metodo_pago,
        id_jugador: jugador?.id_jugador ?? null,
      };
      if (isEdit) {
        await api.put(`/gastos/${movimiento.id_gasto}`, payload);
        onSuccess('Movimiento actualizado correctamente.');
      } else {
        await api.post('/gastos', payload);
        onSuccess(tipo === 'INGRESO' ? 'Entrada registrada.' : 'Salida registrada.');
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al guardar el movimiento.');
    } finally {
      setCargando(false);
    }
  };

  const claseInput = 'w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className={`p-4 sm:p-5 flex items-center justify-between text-white transition-colors duration-300 shrink-0 ${
          tipo === 'INGRESO' ? 'bg-gradient-to-r from-emerald-700 to-teal-800' : 'bg-gradient-to-r from-[#991b1b] to-rose-900'
        }`}>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-100 font-bold">Entradas y salidas</span>
            <h3 className="font-headline text-lg sm:text-xl uppercase tracking-wide">
              {isEdit ? 'Editar movimiento' : (tipo === 'INGRESO' ? 'Entra plata' : 'Sale plata')}
            </h3>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10" aria-label="Cerrar">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl border border-red-200 flex items-center gap-2">
              <FaExclamationCircle className="shrink-0" /> {error}
            </div>
          )}

          {!isEdit && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              {[['INGRESO', 'Entra plata', FaArrowDown, 'bg-emerald-600'], ['EGRESO', 'Sale plata', FaArrowUp, 'bg-[#991b1b]']].map(([valor, texto, Icono, color]) => (
                <button
                  key={valor} type="button" onClick={() => setTipo(valor)}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-headline uppercase tracking-wider transition-all ${
                    tipo === valor ? `${color} text-white shadow-sm` : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icono className="text-[10px]" /> {texto}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Motivo *</label>
            <input
              type="text" required maxLength={50} list="motivos-caja"
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              placeholder={tipo === 'INGRESO' ? 'Ej: Sponsor, Venta de indumentaria, Rifa...' : 'Ej: Sueldo DT, Inscripción liga, Obra...'}
              className={claseInput}
            />
            <datalist id="motivos-caja">
              {sugerencias.map((s) => <option key={s} value={s} />)}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Detalle (opcional)</label>
            <input
              type="text" maxLength={255}
              value={form.concepto}
              onChange={(e) => setForm({ ...form, concepto: e.target.value })}
              placeholder="Ej: DT Primera Azul - marzo"
              className={claseInput}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Monto ($) *</label>
              <input
                type="number" step="0.01" min="0.01" required
                value={form.monto}
                onChange={(e) => setForm({ ...form, monto: e.target.value })}
                placeholder="0"
                className={`${claseInput} font-bold`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Fecha</label>
              <input type="date" value={form.fecha_gasto} onChange={(e) => setForm({ ...form, fecha_gasto: e.target.value })} className={claseInput} />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Método</label>
            <select value={form.metodo_pago} onChange={(e) => setForm({ ...form, metodo_pago: e.target.value })} className={claseInput}>
              {['Efectivo', 'Transferencia', 'MercadoPago', 'Débito', 'Crédito', 'Cheque'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-title font-bold text-slate-700 uppercase mb-1">Jugador (opcional)</label>
            <BuscadorJugador valor={jugador} onChange={setJugador} />
          </div>

          {pendientes.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
              <p className="text-[11px] font-title font-bold text-amber-900 uppercase">
                {jugador.etiqueta} debe esto. Si viene a pagar una de estas, usá Cobrar:
              </p>
              <ul className="space-y-1.5">
                {pendientes.map((c) => (
                  <li key={c.id_cargo} className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-amber-100">
                    <div className="min-w-0">
                      <span className="block text-xs font-title font-bold text-slate-900">{tituloDeuda(c)} · {formatearMonto(c.saldo)}</span>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${c.est.clase}`}>{c.est.texto}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCobrarDeuda?.({ id_jugador: cuenta.id_jugador, nombre: cuenta.nombre, apellido: cuenta.apellido })}
                      className="bg-[#991b1b] hover:bg-[#7f1d1d] text-white px-3 py-1 rounded-lg text-[11px] font-headline uppercase tracking-wider"
                    >
                      Cobrar
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-amber-800">Si no es ninguna, seguí y guardalo como un movimiento suelto.</p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="submit" disabled={cargando}
              className={`flex-1 py-3 rounded-xl font-headline uppercase text-xs tracking-wider transition-colors shadow-sm text-white disabled:opacity-60 ${
                tipo === 'INGRESO' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#991b1b] hover:bg-[#7f1d1d]'
              }`}
            >
              {cargando ? 'Guardando...' : 'Guardar'}
            </button>
            <button type="button" onClick={onClose} className="px-5 py-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-title font-bold text-xs text-slate-700 transition-colors">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Componente Principal FinanzasManager ───────────────────────────────────── */
export default function FinanzasManager({ divisiones = [], mostrarMensaje }) {
  // Anular pagos y movimientos es solo de Superadmin y Administrador (el backend responde 403 al resto)
  const puedeAnular = useAuthStore((s) => ['Superadmin', 'Administrador'].includes(s.usuario?.rol));
  const [tab, setTab] = useState('cobros');
  const [jugadores, setJugadores] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [cargandoJugadores, setCargandoJugadores] = useState(false);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(false);

  // Filtros de cuotas
  const [divisionFiltro, setDivisionFiltro] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');

  // Filtros de movimientos de caja
  const [filtroTipoMov, setFiltroTipoMov] = useState(''); // '' | 'INGRESO' | 'EGRESO'
  const [filtroCategoriaMov, setFiltroCategoriaMov] = useState('');
  const [busquedaMov, setBusquedaMov] = useState('');
  const [filtroJugadorMov, setFiltroJugadorMov] = useState(null); // { id_jugador, etiqueta }
  const [desdeMov, setDesdeMov] = useState('');
  const [hastaMov, setHastaMov] = useState('');
  const [motivosCaja, setMotivosCaja] = useState([]);

  // Paginación de caja (server-side)
  const LIMIT_CAJA = 20;
  const [paginaCaja, setPaginaCaja] = useState(1);
  const [totalMovimientos, setTotalMovimientos] = useState(0);

  // Refs para uso dentro del useCallback estable
  const filtroTipoMovRef   = useRef('');
  const filtroCategoriaMovRef = useRef('');
  const busquedaMovRef     = useRef('');
  const filtroJugadorMovRef = useRef(null);
  const desdeMovRef        = useRef('');
  const hastaMovRef        = useRef('');
  const paginaCajaRef      = useRef(1);
  const busquedaTimeoutRef = useRef(null);

  // Filtros de resumen
  const now = new Date();
  const [resMes, setResMes] = useState(now.getMonth() + 1);
  const [resAnio, setResAnio] = useState(now.getFullYear());
  const [balanceAnual, setBalanceAnual] = useState(null);

  // Modales
  const [jugadorCuenta, setJugadorCuenta] = useState(null);
  const [mostrarCargarDeuda, setMostrarCargarDeuda] = useState(false);
  const [vistaCobros, setVistaCobros] = useState('jugadores'); // 'jugadores' | 'planilla'
  const [movimientoEditar, setMovimientoEditar] = useState(null);
  const [tipoMovimientoModal, setTipoMovimientoModal] = useState('INGRESO');
  const [mostrarModalMovimiento, setMostrarModalMovimiento] = useState(false);

  const [movimientoAnular, setMovimientoAnular] = useState(null);

  const cargarJugadores = useCallback(async () => {
    setCargandoJugadores(true);
    try {
      const params = new URLSearchParams({ solo_club: 'true' });
      if (divisionFiltro) params.set('id_division', divisionFiltro);
      const res = await api.get(`/jugadores?${params.toString()}`);
      setJugadores((res.data.data || []).map(j => ({
        ...j,
        jugador_nombre: nombreJugador(j),
        equipos_texto: (j.equipos_asignados || []).map(e => e.nombre_equipo).join(', '),
      })));
    } catch (err) {
      console.error('[FinanzasManager] cargarJugadores:', err);
    } finally {
      setCargandoJugadores(false);
    }
  }, [divisionFiltro]);

  const cargarMovimientos = useCallback(async () => {
    setCargandoMovimientos(true);
    try {
      const params = new URLSearchParams();
      if (filtroTipoMovRef.current === FILTRO_ANULADOS) params.append('anulados', 'true');
      else if (filtroTipoMovRef.current)  params.append('tipo',   filtroTipoMovRef.current);
      if (filtroCategoriaMovRef.current)  params.append('categoria', filtroCategoriaMovRef.current);
      if (busquedaMovRef.current.trim())  params.append('q',      busquedaMovRef.current.trim());
      if (filtroJugadorMovRef.current)    params.append('id_jugador', String(filtroJugadorMovRef.current.id_jugador));
      // Días completos en hora del club
      if (desdeMovRef.current) params.append('desde', `${desdeMovRef.current}T00:00:00-03:00`);
      if (hastaMovRef.current) params.append('hasta', `${hastaMovRef.current}T23:59:59-03:00`);
      params.append('limit',  String(LIMIT_CAJA));

      const pedirPagina = () => {
        params.set('offset', String((paginaCajaRef.current - 1) * LIMIT_CAJA));
        return api.get(`/gastos?${params.toString()}`);
      };

      let res = await pedirPagina();
      // Si se anuló el último movimiento de la última página, volver a la anterior
      while (!res.data.data?.movimientos?.length && paginaCajaRef.current > 1) {
        paginaCajaRef.current -= 1;
        setPaginaCaja(paginaCajaRef.current);
        res = await pedirPagina();
      }
      setMovimientos(res.data.data?.movimientos || []);
      setTotalMovimientos(res.data.data?.total  || 0);
    } catch (err) {
      console.error('[FinanzasManager] cargarMovimientos:', err);
    } finally {
      setCargandoMovimientos(false);
    }
  }, []); // identidad estable: lee filtros desde refs

  const cargarResumen = useCallback(async () => {
    try {
      const [res, resBalance] = await Promise.all([
        api.get(`/gastos/resumen?mes=${resMes}&anio=${resAnio}`),
        api.get(`/gastos/balance?anio=${resAnio}`),
      ]);
      setResumen(res.data.data);
      setBalanceAnual(resBalance.data.data);
    } catch (err) {
      console.error('[FinanzasManager] cargarResumen:', err);
    }
  }, [resMes, resAnio]);

  useEffect(() => {
    if (tab === 'cobros') cargarJugadores();
    if (tab === 'caja') cargarMovimientos();
    if (tab === 'resumen') cargarResumen();
  }, [tab, cargarJugadores, cargarMovimientos, cargarResumen]);

  useEffect(() => {
    return () => clearTimeout(busquedaTimeoutRef.current);
  }, []);

  // Motivos ya usados, para sugerir en el filtro de la caja
  useEffect(() => {
    if (tab !== 'caja') return;
    api.get('/gastos/categorias').then(res => setMotivosCaja((res.data.data || []).map(c => c.categoria))).catch(() => {});
  }, [tab]);

  // Conteos rápidos de cuotas
  const conteos = jugadores.reduce((acc, j) => {
    const k = j.estado_cuota || 'Al dia';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  // Filtrado de jugadores
  const jugadoresFiltrados = jugadores.filter(j => {
    if (estadoFiltro && j.estado_cuota !== estadoFiltro) return false;
    if (busqueda) {
      const q = busqueda.toLowerCase();
      const matchNom = j.jugador_nombre?.toLowerCase().includes(q);
      const matchDni = j.dni?.toLowerCase().includes(q);
      if (!matchNom && !matchDni) return false;
    }
    return true;
  });
  const paginacionCuotas = usePaginacion(jugadoresFiltrados, 15, `${divisionFiltro}|${estadoFiltro}|${busqueda}`);

  // Handlers para filtros de caja (sincronizan ref + estado + recargan)
  const handleCambioTipoMov = (val) => {
    setFiltroTipoMov(val);
    filtroTipoMovRef.current = val;
    setPaginaCaja(1);
    paginaCajaRef.current = 1;
    cargarMovimientos();
  };

  const recargarDesdePrimera = () => {
    setPaginaCaja(1);
    paginaCajaRef.current = 1;
    cargarMovimientos();
  };

  const handleCambioCategoriaMov = (val) => {
    setFiltroCategoriaMov(val);
    filtroCategoriaMovRef.current = val;
    clearTimeout(busquedaTimeoutRef.current);
    busquedaTimeoutRef.current = setTimeout(recargarDesdePrimera, 450);
  };

  const handleCambioJugadorMov = (val) => {
    setFiltroJugadorMov(val);
    filtroJugadorMovRef.current = val;
    recargarDesdePrimera();
  };

  const handleCambioFechaMov = (campo, val) => {
    if (campo === 'desde') { setDesdeMov(val); desdeMovRef.current = val; } else { setHastaMov(val); hastaMovRef.current = val; }
    recargarDesdePrimera();
  };

  const limpiarFiltrosMov = () => {
    setBusquedaMov(''); busquedaMovRef.current = '';
    setFiltroTipoMov(''); filtroTipoMovRef.current = '';
    setFiltroCategoriaMov(''); filtroCategoriaMovRef.current = '';
    setFiltroJugadorMov(null); filtroJugadorMovRef.current = null;
    setDesdeMov(''); desdeMovRef.current = '';
    setHastaMov(''); hastaMovRef.current = '';
    recargarDesdePrimera();
  };
  const hayFiltrosMov = Boolean(busquedaMov || filtroTipoMov || filtroCategoriaMov || filtroJugadorMov || desdeMov || hastaMov);

  const handleCambioBusquedaMov = (val) => {
    setBusquedaMov(val);
    busquedaMovRef.current = val;
    clearTimeout(busquedaTimeoutRef.current);
    busquedaTimeoutRef.current = setTimeout(() => {
      setPaginaCaja(1);
      paginaCajaRef.current = 1;
      cargarMovimientos();
    }, 450);
  };

  const handleCambioPaginaCaja = (nuevaPagina) => {
    setPaginaCaja(nuevaPagina);
    paginaCajaRef.current = nuevaPagina;
    cargarMovimientos();
  };

  const totalPaginasCaja = Math.ceil(totalMovimientos / LIMIT_CAJA);

  return (
    <div className="space-y-6">
      {/* ─── Encabezado Institucional de Finanzas ─────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-[#1e1b4b] text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] font-mono tracking-widest text-slate-300 uppercase">Tesorería Central</span>
            </div>
            <h1 className="font-headline text-2xl uppercase tracking-wide mt-0.5">Finanzas del Club</h1>
            <p className="text-xs text-slate-300 font-title mt-0.5">
              Cuotas de los jugadores, toda la plata que entra y sale, y el balance del año.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setMovimientoEditar(null);
                setTipoMovimientoModal('INGRESO');
                setMostrarModalMovimiento(true);
              }}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-headline uppercase text-xs tracking-wider transition-all shadow-sm hover:scale-102"
            >
              <FaPlus /> Entra plata
            </button>
            <button
              onClick={() => {
                setMovimientoEditar(null);
                setTipoMovimientoModal('EGRESO');
                setMostrarModalMovimiento(true);
              }}
              className="flex items-center gap-2 bg-[#991b1b] hover:bg-[#7f1d1d] text-white px-4 py-2.5 rounded-xl font-headline uppercase text-xs tracking-wider transition-all shadow-sm hover:scale-102"
            >
              <FaPlus /> Sale plata
            </button>
          </div>
        </div>

        {/* Pestañas de Navegación */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2 overflow-x-auto">
          {[
            { id: 'cobros',  label: 'Cuotas y deudas',     icon: FaMoneyBillWave },
            { id: 'caja',    label: 'Entradas y salidas',  icon: FaCoins         },
            { id: 'resumen', label: 'Balance',             icon: FaChartLine     },
          ].map(t => {
            const Icon = t.icon;
            const activo = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 py-4 px-4 text-xs font-headline uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
                  activo
                    ? 'border-[#991b1b] text-[#991b1b] bg-white font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`text-sm ${activo ? 'text-[#991b1b]' : 'text-slate-400'}`} />
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="px-6 py-2.5 text-xs text-slate-600 font-title bg-white">
          {{
            cobros: 'Lo que deben los jugadores. Tocá un jugador para ver sus deudas y cobrar.',
            caja: 'Toda la plata que entra o sale del club. Los cobros de cuotas aparecen solos.',
            resumen: 'Cuánto entró y salió por motivo, mes a mes.',
          }[tab]}
        </p>
      </div>

      {/* ═══ TAB 1: COBROS Y DEUDAS ═══ */}
      {tab === 'cobros' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Acciones y tarjetas resumen */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-300 overflow-hidden bg-white" role="radiogroup" aria-label="Vista de cobros">
              {[['jugadores', 'Por jugador'], ['planilla', 'Planilla por equipo']].map(([id, label]) => (
                <button
                  key={id} type="button" role="radio" aria-checked={vistaCobros === id}
                  onClick={() => setVistaCobros(id)}
                  className={`px-3 py-2 text-xs font-title font-bold transition-colors ${
                    vistaCobros === id ? 'bg-[#151f89] text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMostrarCargarDeuda(true)}
              className="flex items-center gap-2 bg-[#991b1b] hover:bg-[#7f1d1d] text-white px-4 py-2 rounded-xl font-headline uppercase text-xs tracking-wider shadow-sm"
            >
              <FaPlus /> Cargar cuota o deuda
            </button>
            </div>
          </div>

          {vistaCobros === 'planilla' ? <PlanillaEquipo /> : (<>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { estado: 'Al dia',    icon: FaCheckCircle, bg: 'bg-emerald-50/70', border: 'border-emerald-200', text: 'text-emerald-700', num: 'text-emerald-800' },
              { estado: 'Pendiente', icon: FaClock,       bg: 'bg-amber-50/70',   border: 'border-amber-200',   text: 'text-amber-700',   num: 'text-amber-800'   },
              { estado: 'Sin cuotas', icon: FaRegFileAlt, bg: 'bg-sky-50/70',     border: 'border-sky-200',     text: 'text-sky-700',     num: 'text-sky-800'     },
              { estado: 'Inactivo',  icon: FaUserSlash,   bg: 'bg-slate-100',     border: 'border-slate-200',   text: 'text-slate-500',   num: 'text-slate-700'   },
            ].map(({ estado, icon: Icon, bg, border, text, num }) => (
              <button
                key={estado}
                onClick={() => setEstadoFiltro(estadoFiltro === estado ? '' : estado)}
                className={`${bg} border ${border} rounded-2xl p-4 text-left transition-all hover:shadow-sm ${
                  estadoFiltro === estado ? 'ring-2 ring-[#991b1b]' : ''
                }`}
              >
                <div className={`${text} mb-1 flex items-center justify-between`}>
                  <Icon className="text-sm" />
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider hidden sm:inline">Filtrar</span>
                </div>
                <div className={`font-headline text-3xl ${num}`}>{conteos[estado] || 0}</div>
                <div className={`text-[11px] sm:text-xs ${text} font-title font-bold uppercase mt-0.5`}>
                  {ESTADO_CONFIG[estado]?.label}
                </div>
              </button>
            ))}
          </div>

          {/* Filtros */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-sm">
            <div className="flex items-center gap-2 text-slate-400 shrink-0">
              <FaFilter className="text-xs" />
              <span className="text-xs font-title font-bold text-slate-600 uppercase">Filtros</span>
            </div>
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-3 text-slate-400 text-xs" />
              <input
                type="text"
                placeholder="Buscar por nombre o DNI..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30"
              />
            </div>
            <select
              value={divisionFiltro}
              onChange={e => setDivisionFiltro(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="">Todas las divisiones</option>
              {divisiones.map(d => (
                <option key={d.id_division} value={d.id_division}>{d.nombre_division}</option>
              ))}
            </select>
            <select
              value={estadoFiltro}
              onChange={e => setEstadoFiltro(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="">Todos los estados</option>
              <option value="Al dia">Al día</option>
              <option value="Pendiente">Con deuda vencida</option>
              <option value="Sin cuotas">Sin cuotas cargadas</option>
              <option value="Inactivo">Inactivo</option>
            </select>
            <button
              onClick={cargarJugadores}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 text-xs font-title font-bold transition-colors shrink-0"
            >
              <FaSyncAlt className={cargandoJugadores ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refrescar</span>
            </button>
          </div>

          <div id={paginacionCuotas.idLista} className="scroll-mt-24" />

          {/* Vista móvil */}
          <div className="block md:hidden space-y-3">
            {cargandoJugadores ? (
              <div className="p-8 text-center text-slate-400 font-title text-xs">Cargando jugadores...</div>
            ) : jugadoresFiltrados.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-title text-xs">No se encontraron jugadores.</div>
            ) : (
              paginacionCuotas.visibles.map(j => (
                <div key={j.id_jugador} className={`bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 ${j.es_inactivo ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 text-sm block leading-tight">{j.jugador_nombre}</span>
                      <span className="text-[11px] text-slate-400 font-mono break-words">{j.equipos_texto || 'Sin equipo'}</span>
                    </div>
                    <EstadoBadge estado={j.estado_cuota} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className={`font-title font-bold ${resumenDeudaJugador(j).color}`}>{resumenDeudaJugador(j).texto}</span>
                    <button
                      onClick={() => setJugadorCuenta(j)}
                      className="bg-[#991b1b] hover:bg-[#7f1d1d] text-white px-3.5 py-1.5 rounded-xl text-xs font-headline uppercase tracking-wider transition-colors shadow-sm shrink-0"
                    >
                      Ver y cobrar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Vista escritorio */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {cargandoJugadores ? (
              <div className="p-12 text-center text-slate-400 font-title text-sm">Cargando jugadores...</div>
            ) : jugadoresFiltrados.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-title text-sm">No se encontraron jugadores.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-headline text-[11px] text-slate-500 uppercase tracking-wider">
                      <th className="p-3.5">Jugador / Socio</th>
                      <th className="p-3.5">Equipos</th>
                      <th className="p-3.5">Situación</th>
                      <th className="p-3.5">Estado</th>
                      <th className="p-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-title text-xs">
                    {paginacionCuotas.visibles.map(j => (
                      <tr key={j.id_jugador} className={`hover:bg-slate-50/80 transition-colors ${j.es_inactivo ? 'opacity-50' : ''}`}>
                        <td className="p-3.5">
                          <span className="font-bold text-slate-900 block text-sm">{j.jugador_nombre}</span>
                          <span className="text-[11px] text-slate-400 font-mono">DNI: {j.dni || '—'}</span>
                        </td>
                        <td className="p-3.5 text-slate-600 font-bold">{j.equipos_texto || '—'}</td>
                        <td className={`p-3.5 font-bold ${resumenDeudaJugador(j).color}`}>{resumenDeudaJugador(j).texto}</td>
                        <td className="p-3.5"><EstadoBadge estado={j.estado_cuota} /></td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => setJugadorCuenta(j)}
                            className="bg-[#991b1b] hover:bg-[#7f1d1d] text-white px-3 py-1.5 rounded-lg text-[11px] font-headline uppercase tracking-wider transition-colors shadow-sm"
                          >
                            Ver y cobrar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!cargandoJugadores && <Paginacion paginacion={paginacionCuotas} singular="jugador" plural="jugadores" />}
          </>)}
        </div>
      )}

      {/* ═══ TAB 2: LIBRO DE CAJA (ENTRADAS Y GASTOS) ═══ */}
      {tab === 'caja' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Filtros: texto, entra/sale, motivo, jugador y fechas */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm">
            <div className="relative">
              <FaSearch className="absolute left-3 top-3 text-slate-400 text-xs" />
              <input
                type="text"
                placeholder="Buscar por motivo o detalle..."
                value={busquedaMov}
                onChange={e => handleCambioBusquedaMov(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#991b1b]/30"
              />
            </div>
            <select
              value={filtroTipoMov}
              onChange={e => handleCambioTipoMov(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="">Entra y sale</option>
              <option value="INGRESO">Solo lo que entra</option>
              <option value="EGRESO">Solo lo que sale</option>
              <option value={FILTRO_ANULADOS}>Anulados</option>
            </select>
            <input
              type="text" list="motivos-filtro"
              placeholder="Motivo"
              value={filtroCategoriaMov}
              onChange={e => handleCambioCategoriaMov(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
            />
            <datalist id="motivos-filtro">
              {motivosCaja.map(m => <option key={m} value={m} />)}
            </datalist>
            <BuscadorJugador valor={filtroJugadorMov} onChange={handleCambioJugadorMov} placeholder="Jugador" />
            <label className="flex items-center gap-2 text-[11px] font-title font-bold text-slate-500 uppercase">
              Desde
              <input type="date" value={desdeMov} onChange={e => handleCambioFechaMov('desde', e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none" />
            </label>
            <label className="flex items-center gap-2 text-[11px] font-title font-bold text-slate-500 uppercase">
              Hasta
              <input type="date" value={hastaMov} onChange={e => handleCambioFechaMov('hasta', e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700 focus:outline-none" />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              {hayFiltrosMov && (
                <button onClick={limpiarFiltrosMov} className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl text-slate-700 text-xs font-title font-bold">
                  Limpiar filtros
                </button>
              )}
              <button
                onClick={cargarMovimientos}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 text-xs font-title font-bold transition-colors"
              >
                <FaSyncAlt className={cargandoMovimientos ? 'animate-spin' : ''} />
                <span>Refrescar</span>
              </button>
            </div>
          </div>

          {/* Vista móvil: Cards de movimientos */}
          <div className="block md:hidden space-y-3">
            {cargandoMovimientos ? (
              <div className="p-8 text-center text-slate-400 font-title text-xs">Cargando libro de caja...</div>
            ) : movimientos.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-title text-xs">No hay movimientos registrados con los filtros aplicados.</div>
            ) : (
              movimientos.map(m => {
                const esIngreso = m.tipo === 'INGRESO';
                const anulado = m.activo === false;
                return (
                  <div key={m.id_gasto} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                          esIngreso
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {esIngreso ? <FaArrowDown className="text-[9px]" /> : <FaArrowUp className="text-[9px]" />}
                          {esIngreso ? 'Entra' : 'Sale'}
                        </span>
                        <OrigenMovimiento movimiento={m} />
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{m.categoria}</h4>
                        {m.concepto && m.concepto !== m.categoria && (
                          <span className="block text-[11px] text-slate-600">{m.concepto}</span>
                        )}
                        <span className="text-[11px] text-slate-500 font-medium">
                          {m.nombre_jugador ? `${m.nombre_jugador} · ` : ''}{m.metodo_pago || 'Efectivo'}
                        </span>
                        {anulado && <DetalleAnulacion movimiento={m} />}
                      </div>
                      <div className={`font-headline text-lg font-bold shrink-0 ${anulado ? 'text-slate-400 line-through' : esIngreso ? 'text-emerald-600' : 'text-red-600'}`}>
                        {esIngreso ? '+' : '-'}{formatMoney(m.monto)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400 font-mono">
                      <span>{formatFecha(m.fecha_gasto)}</span>
                      {!anulado && (
                        <div className="flex items-center gap-2">
                          {!m.id_pago && !m.id_cuota && (
                            <button
                              onClick={() => {
                                setMovimientoEditar(m);
                                setTipoMovimientoModal(m.tipo);
                                setMostrarModalMovimiento(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                              title="Editar movimiento"
                            >
                              <FaEdit className="text-xs" />
                            </button>
                          )}
                          {puedeAnular && (
                          <button
                            onClick={() => setMovimientoAnular(m)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                            title="Anular movimiento"
                          >
                            <FaTrash className="text-xs" />
                          </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Vista escritorio: Tabla de Movimientos */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {cargandoMovimientos ? (
              <div className="p-12 text-center text-slate-400 font-title text-sm">Cargando libro de caja...</div>
            ) : movimientos.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <FaReceipt className="mx-auto text-3xl text-slate-300" />
                <p className="text-slate-400 font-title text-sm">No hay movimientos registrados con los filtros aplicados.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-headline text-[11px] text-slate-500 uppercase tracking-wider">
                      <th className="p-3.5">Tipo</th>
                      <th className="p-3.5">Motivo y detalle</th>
                      <th className="p-3.5">Jugador</th>
                      <th className="p-3.5">Método</th>
                      <th className="p-3.5">Fecha</th>
                      <th className="p-3.5 text-right">Monto</th>
                      <th className="p-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-title text-xs">
                    {movimientos.map(m => {
                      const esIngreso = m.tipo === 'INGRESO';
                      const anulado = m.activo === false;
                      return (
                        <tr key={m.id_gasto} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3.5">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              esIngreso
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}>
                              {esIngreso ? <FaArrowDown className="text-[9px]" /> : <FaArrowUp className="text-[9px]" />}
                              {esIngreso ? 'Entra' : 'Sale'}
                            </span>
                            <div className="mt-1"><OrigenMovimiento movimiento={m} /></div>
                          </td>
                          <td className="p-3.5">
                            <span className="font-bold text-slate-900 text-sm block">{m.categoria}</span>
                            {m.concepto && m.concepto !== m.categoria && (
                              <span className="text-[11px] text-slate-500">{m.concepto}</span>
                            )}
                            {anulado && <DetalleAnulacion movimiento={m} />}
                          </td>
                          <td className="p-3.5 text-slate-600 font-medium">{m.nombre_jugador || '—'}</td>
                          <td className="p-3.5 text-slate-500 font-medium">{m.metodo_pago || 'Efectivo'}</td>
                          <td className="p-3.5 text-slate-500 font-mono">{formatFecha(m.fecha_gasto)}</td>
                          <td className="p-3.5 text-right font-headline text-base">
                            <span className={anulado ? 'text-slate-400 line-through' : esIngreso ? 'text-emerald-600' : 'text-red-600'}>
                              {esIngreso ? '+' : '-'}{formatMoney(m.monto)}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            {!anulado && (
                              <div className="flex items-center justify-end gap-1.5">
                                {!m.id_pago && !m.id_cuota && (
                                  <button
                                    onClick={() => {
                                      setMovimientoEditar(m);
                                      setTipoMovimientoModal(m.tipo);
                                      setMostrarModalMovimiento(true);
                                    }}
                                    className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                                    title="Editar movimiento"
                                  >
                                    <FaEdit className="text-xs" />
                                  </button>
                                )}
                                {puedeAnular && (
                                <button
                                  onClick={() => setMovimientoAnular(m)}
                                  className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                                  title="Anular movimiento"
                                >
                                  <FaTrash className="text-xs" />
                                </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Paginación */}
          {totalPaginasCaja > 1 && (
            <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
              <span className="text-xs text-slate-500 font-title">
                {totalMovimientos} movimientos · página {paginaCaja} de {totalPaginasCaja}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleCambioPaginaCaja(paginaCaja - 1)}
                  disabled={paginaCaja <= 1 || cargandoMovimientos}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Anterior
                </button>
                {Array.from({ length: Math.min(totalPaginasCaja, 5) }, (_, i) => {
                  const page = totalPaginasCaja <= 5
                    ? i + 1
                    : paginaCaja <= 3 ? i + 1
                    : paginaCaja >= totalPaginasCaja - 2 ? totalPaginasCaja - 4 + i
                    : paginaCaja - 2 + i;
                  return (
                    <button
                      key={page}
                      onClick={() => handleCambioPaginaCaja(page)}
                      disabled={cargandoMovimientos}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${
                        page === paginaCaja
                          ? 'bg-[#151f89] text-white'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  onClick={() => handleCambioPaginaCaja(paginaCaja + 1)}
                  disabled={paginaCaja >= totalPaginasCaja || cargandoMovimientos}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 3: BALANCE Y TESORERÍA ═══ */}
      {tab === 'resumen' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Selector de Período */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-2">
              <FaCoins className="text-[#991b1b]" />
              <span className="font-headline uppercase text-sm text-slate-800">Período Fiscal</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={resMes}
                onChange={e => setResMes(parseInt(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
              >
                {MESES.slice(1).map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
              <select
                value={resAnio}
                onChange={e => setResAnio(parseInt(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
              >
                {Array.from({ length: 5 }, (_, i) => now.getFullYear() - 3 + i).map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <button
                onClick={cargarResumen}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors"
                title="Actualizar balance"
              >
                <FaSyncAlt className="text-xs" />
              </button>
            </div>
          </div>

          {resumen && (
            <>
              {/* Tarjetas de Balance General */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Ingresos Totales */}
                <div className="bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30 border border-emerald-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between text-emerald-700 mb-2">
                    <span className="text-xs font-headline uppercase tracking-wider">Total Ingresos</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <FaArrowDown className="text-xs" />
                    </div>
                  </div>
                  <div className="font-headline text-3xl text-emerald-800">
                    {formatMoney(resumen.ingresos.total_ingresos)}
                  </div>
                  <div className="mt-3 pt-3 border-t border-emerald-100 space-y-1 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Cobros a jugadores:</span>
                      <strong className="text-emerald-700">{formatMoney(resumen.ingresos.total_cobros)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Otros ingresos:</span>
                      <strong className="text-emerald-700">{formatMoney(resumen.ingresos.total_otros)}</strong>
                    </div>
                  </div>
                </div>

                {/* Gastos Totales */}
                <div className="bg-gradient-to-br from-red-50 via-white to-red-50/30 border border-red-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between text-red-700 mb-2">
                    <span className="text-xs font-headline uppercase tracking-wider">Total Egresos</span>
                    <div className="w-8 h-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
                      <FaArrowUp className="text-xs" />
                    </div>
                  </div>
                  <div className="font-headline text-3xl text-red-700">
                    {formatMoney(resumen.egresos.total_gastos)}
                  </div>
                  <div className="mt-3 pt-3 border-t border-red-100 space-y-1 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Operaciones registradas:</span>
                      <strong className="text-slate-800">{resumen.egresos.cantidad_gastos}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Promedio por gasto:</span>
                      <strong className="text-slate-800">
                        {formatMoney(resumen.egresos.cantidad_gastos ? (resumen.egresos.total_gastos / resumen.egresos.cantidad_gastos) : 0)}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Balance Neto */}
                <div className={`bg-gradient-to-br ${
                  resumen.balance >= 0
                    ? 'from-blue-50 via-white to-indigo-50/30 border-blue-200'
                    : 'from-amber-50 via-white to-red-50/30 border-amber-300'
                } border rounded-2xl p-5 shadow-sm`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-headline uppercase tracking-wider text-slate-700">Balance Neto</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      resumen.balance >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {resumen.balance >= 0 ? 'Superávit' : 'Déficit'}
                    </span>
                  </div>
                  <div className={`font-headline text-3xl ${resumen.balance >= 0 ? 'text-blue-900' : 'text-red-700'}`}>
                    {resumen.balance >= 0 ? '+' : ''}{formatMoney(resumen.balance)}
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                    {resumen.balance >= 0 ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                        <FaCheckCircle /> Las finanzas del club se mantienen en superávit este mes.
                      </span>
                    ) : (
                      <span className="text-red-700 font-semibold flex items-center gap-1.5">
                        <FaExclamationCircle /> Los gastos del período superan los ingresos recaudados.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Desglose por Categorías */}
              {resumen.deudas && (
                <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 font-bold">Deuda de jugadores (hoy)</span>
                    <div className="font-headline text-2xl text-slate-900">{formatMoney(resumen.deudas.pendiente)}</div>
                  </div>
                  <div className="text-xs text-slate-600 font-title">
                    Vencido: <strong className="text-red-700">{formatMoney(resumen.deudas.vencida)}</strong>
                    {' · '}{resumen.deudas.jugadores_con_deuda_vencida} jugador{resumen.deudas.jugadores_con_deuda_vencida === 1 ? '' : 'es'} con deuda vencida
                  </div>
                </div>
              )}

              {balanceAnual && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
                    <h3 className="font-headline text-sm uppercase text-slate-800 tracking-wider flex items-center gap-2">
                      <FaTag className="text-[#991b1b]" /> Balance {balanceAnual.anio} por motivo
                    </h3>
                    {balanceAnual.filas.length > 0 && (
                      <button
                        onClick={() => descargarBalance(balanceAnual)}
                        className="flex items-center gap-2 bg-[#151f89] hover:bg-[#303a9f] text-white px-4 py-2 rounded-xl font-headline uppercase text-xs tracking-wider"
                      >
                        Descargar Excel
                      </button>
                    )}
                  </div>
                  {balanceAnual.filas.length === 0 ? (
                    <p className="p-8 text-center text-slate-400 font-title text-sm">No hay movimientos en {balanceAnual.anio}.</p>
                  ) : (
                    <TablaBalance balance={balanceAnual} />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Modales ── */}
      {jugadorCuenta && (
        <EstadoCuentaModal
          jugador={jugadorCuenta}
          onClose={() => setJugadorCuenta(null)}
          onCambio={() => { cargarJugadores(); cargarMovimientos(); }}
        />
      )}

      {mostrarCargarDeuda && (
        <CargarDeudaModal
          onClose={() => setMostrarCargarDeuda(false)}
          onCargado={(msg) => {
            mostrarMensaje?.('exito', msg);
            cargarJugadores();
          }}
        />
      )}


      {mostrarModalMovimiento && (
        <ModalMovimiento
          movimiento={movimientoEditar}
          tipoInicial={tipoMovimientoModal}
          onClose={() => {
            setMostrarModalMovimiento(false);
            setMovimientoEditar(null);
          }}
          onSuccess={(msg) => {
            mostrarMensaje && mostrarMensaje('exito', msg);
            cargarMovimientos();
            if (tab === 'resumen') cargarResumen();
          }}
          onCobrarDeuda={(j) => {
            setMostrarModalMovimiento(false);
            setMovimientoEditar(null);
            setJugadorCuenta(j);
          }}
        />
      )}

      {movimientoAnular && (
        <ModalAnularMovimiento
          movimiento={movimientoAnular}
          onClose={() => setMovimientoAnular(null)}
          onSuccess={(msg) => {
            mostrarMensaje && mostrarMensaje('exito', msg);
            cargarMovimientos();
          }}
        />
      )}
    </div>
  );
}
