const { query, withTransaction } = require('../config/db');
const { respuestaExito, respuestaError } = require('../utils/respuesta');
const { anularPago } = require('./cobro.controller');
const { exprDeuda, SQL_CARGOS_CON_SALDO } = require('../utils/deudas');

// Categoría de los cobros de cuota del modelo anterior (movimientos viejos de la demo): no se carga a mano
const CATEGORIA_CUOTA_ANTERIOR = 'Cuota Socio';

const textoONull = (v) => (v === undefined || v === null ? null : String(v).trim() || null);

/**
 * Una deuda pendiente no se cobra como movimiento suelto: si es un INGRESO de un jugador y el motivo coincide
 * (sin mayúsculas ni espacios) con un concepto que ese jugador debe, devuelve el aviso; si no, null.
 */
async function avisoDeudaPendiente(tipo, idJugador, categoria) {
  if (tipo !== 'INGRESO' || !idJugador || !categoria) return null;
  const { rows } = await query(
    `SELECT j.apellido, j.nombre, s.concepto
     FROM (${SQL_CARGOS_CON_SALDO}) s
     JOIN public.jugador j ON j.id_jugador = s.id_jugador
     WHERE s.id_jugador = $1 AND NOT s.no_corresponde AND s.saldo > 0
       AND lower(trim(s.concepto)) = lower(trim($2))
     LIMIT 1`,
    [idJugador, categoria]
  );
  if (rows.length === 0) return null;
  const d = rows[0];
  return `${d.apellido} ${d.nombre} debe ${d.concepto}: cobralo con el botón Cobrar para que la deuda quede saldada.`;
}

async function jugadorExiste(idJugador) {
  const { rows } = await query(`SELECT 1 FROM public.jugador WHERE id_jugador = $1 AND activo`, [idJugador]);
  return rows.length > 0;
}

// GET /api/gastos — Movimientos de tesorería (Entradas y Gastos del club).
// Filtros opcionales: ?tipo=INGRESO|EGRESO ?categoria= ?id_jugador= ?desde= ?hasta= ?q= ?limit= ?offset= ?anulados=true
const obtenerTodos = async (req, res) => {
  try {
    const { tipo, categoria, id_jugador, desde, hasta, q, limit, offset, anulados } = req.query;
    const limitNum  = Math.min(parseInt(limit)  || 20, 100);
    const offsetNum = Math.max(parseInt(offset) || 0,  0);

    let sql = `SELECT g.*, u.nombre_completo AS anulado_por_nombre,
                      CASE WHEN j.id_jugador IS NOT NULL THEN j.apellido || ', ' || j.nombre END AS nombre_jugador,
                      (g.id_pago IS NOT NULL) AS es_cobro,
                      COUNT(*) OVER() AS total_count
               FROM public.gasto_club g
               LEFT JOIN public.perfil_usuario u ON u.id_perfil = g.anulado_por
               LEFT JOIN public.jugador j ON j.id_jugador = g.id_jugador
               WHERE g.activo = ${anulados === 'true' ? 'FALSE' : 'TRUE'}`;
    const params = [];

    if (tipo) {
      params.push(tipo.toUpperCase());
      sql += ` AND tipo = $${params.length}`;
    }
    if (categoria) {
      params.push(categoria);
      sql += ` AND lower(trim(g.categoria)) = lower(trim($${params.length}))`;
    }
    if (id_jugador) {
      params.push(parseInt(id_jugador, 10));
      sql += ` AND g.id_jugador = $${params.length}`;
    }
    if (desde) {
      params.push(desde);
      sql += ` AND fecha_gasto >= $${params.length}`;
    }
    if (hasta) {
      params.push(hasta);
      sql += ` AND fecha_gasto <= $${params.length}`;
    }
    if (q) {
      params.push(`%${q.trim()}%`);
      sql += ` AND (g.concepto ILIKE $${params.length} OR g.categoria ILIKE $${params.length})`;
    }

    sql += ` ORDER BY fecha_gasto DESC, id_gasto DESC`;
    params.push(limitNum, offsetNum);
    sql += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const { rows } = await query(sql, params);
    const total = rows.length > 0 ? parseInt(rows[0].total_count) : 0;
    const movimientos = rows.map(({ total_count, ...rest }) => rest);

    return respuestaExito(res, { movimientos, total, limit: limitNum, offset: offsetNum }, 'Movimientos financieros obtenidos correctamente.');
  } catch (error) {
    console.error('[gasto.controller] obtenerTodos error:', error);
    return respuestaError(res, 'Error al obtener los movimientos.', 500, error.message);
  }
};

// GET /api/gastos/categorias?tipo= — Motivos ya usados (para sugerir), sin repetir por mayúsculas, del más usado al menos
const obtenerCategorias = async (req, res) => {
  try {
    const tipo = req.query.tipo ? String(req.query.tipo).toUpperCase() : null;
    const { rows } = await query(
      `SELECT mode() WITHIN GROUP (ORDER BY trim(categoria)) AS categoria, tipo, COUNT(*)::int AS usos
       FROM public.gasto_club
       WHERE activo AND categoria IS NOT NULL AND trim(categoria) <> '' AND ($1::varchar IS NULL OR tipo = $1)
       GROUP BY lower(trim(categoria)), tipo
       ORDER BY usos DESC, categoria`,
      [tipo]
    );
    return respuestaExito(res, rows, 'Motivos obtenidos correctamente.');
  } catch (error) {
    console.error('[gasto.controller] obtenerCategorias error:', error);
    return respuestaError(res, 'Error al obtener los motivos.', 500, error.message);
  }
};

// GET /api/gastos/balance?anio= — Balance del año como el Excel: una fila por motivo (entradas y salidas), una
// columna por mes, y al pie entradas, salidas, saldo del mes y acumulado. El mes es el de Argentina.
const obtenerBalance = async (req, res) => {
  try {
    const anio = parseInt(req.query.anio, 10) || new Date().getFullYear();
    const { rows } = await query(
      `WITH m AS (
         SELECT tipo, lower(trim(categoria)) AS clave, trim(categoria) AS categoria, monto,
                EXTRACT(MONTH FROM (fecha_gasto AT TIME ZONE 'America/Argentina/Buenos_Aires'))::int AS mes
         FROM public.gasto_club
         WHERE activo AND EXTRACT(YEAR FROM (fecha_gasto AT TIME ZONE 'America/Argentina/Buenos_Aires')) = $1
       )
       SELECT tipo, mode() WITHIN GROUP (ORDER BY categoria) AS categoria,
              array_agg(mes) AS meses_lista, array_agg(monto) AS montos, SUM(monto) AS total
       FROM m GROUP BY tipo, clave`,
      [anio]
    );
    const vacio = () => Array(12).fill(0);
    const redondear = (n) => Math.round(n * 100) / 100;
    const filas = rows.map((r) => {
      const meses = vacio();
      r.meses_lista.forEach((mes, i) => { meses[mes - 1] += Number(r.montos[i]); });
      return { tipo: r.tipo, categoria: r.categoria, meses: meses.map(redondear), total: redondear(Number(r.total)) };
    }).sort((a, b) => (a.tipo === b.tipo ? b.total - a.total : a.tipo === 'INGRESO' ? -1 : 1));

    const ingresos = vacio();
    const egresos = vacio();
    filas.forEach((f) => f.meses.forEach((v, i) => { (f.tipo === 'INGRESO' ? ingresos : egresos)[i] += v; }));
    const saldo = ingresos.map((v, i) => redondear(v - egresos[i]));
    let corrido = 0;
    const acumulado = saldo.map((v) => { corrido = redondear(corrido + v); return corrido; });

    return respuestaExito(res, {
      anio,
      filas,
      totales: { ingresos: ingresos.map(redondear), egresos: egresos.map(redondear), saldo, acumulado },
    }, 'Balance obtenido correctamente.');
  } catch (error) {
    console.error('[gasto.controller] obtenerBalance error:', error);
    return respuestaError(res, 'Error al obtener el balance.', 500, error.message);
  }
};

// GET /api/gastos/resumen — Ingresos vs egresos del mes, con desglose por categoría y la deuda de los jugadores.
// Todos los cobros a jugadores ya están en la caja (un INGRESO por pago, con id_pago), así que no se suman aparte.
const obtenerResumen = async (req, res) => {
  try {
    const { mes, anio } = req.query;
    const mesSel = mes ? parseInt(mes) : new Date().getMonth() + 1;
    const anioSel = anio ? parseInt(anio) : new Date().getFullYear();
    // Mes y año en hora de Argentina, igual que el balance anual
    const fechaAr = `(fecha_gasto AT TIME ZONE 'America/Argentina/Buenos_Aires')`;
    const delMes = `activo = TRUE AND EXTRACT(MONTH FROM ${fechaAr}) = $1 AND EXTRACT(YEAR FROM ${fechaAr}) = $2`;

    const [{ rows: [totales] }, { rows: categoriasRows }, { rows: [deudas] }] = await Promise.all([
      query(
        `SELECT COALESCE(SUM(monto) FILTER (WHERE tipo = 'INGRESO'), 0) AS total_ingresos,
                COUNT(*) FILTER (WHERE tipo = 'INGRESO') AS cantidad_ingresos,
                COALESCE(SUM(monto) FILTER (WHERE tipo = 'INGRESO' AND id_pago IS NOT NULL), 0) AS total_cobros,
                COUNT(*) FILTER (WHERE tipo = 'INGRESO' AND id_pago IS NOT NULL) AS cantidad_cobros,
                COALESCE(SUM(monto) FILTER (WHERE tipo = 'EGRESO'), 0) AS total_gastos,
                COUNT(*) FILTER (WHERE tipo = 'EGRESO') AS cantidad_gastos
         FROM public.gasto_club WHERE ${delMes}`,
        [mesSel, anioSel]
      ),
      query(
        `SELECT tipo, categoria, COALESCE(SUM(monto), 0) AS subtotal, COUNT(*) AS cantidad
         FROM public.gasto_club WHERE ${delMes}
         GROUP BY tipo, categoria ORDER BY subtotal DESC`,
        [mesSel, anioSel]
      ),
      // Deuda de hoy (no del mes elegido): lo que los jugadores deben en este momento
      query(
        `SELECT COALESCE(SUM(d.total), 0) AS pendiente, COALESCE(SUM(d.vencida), 0) AS vencida,
                COUNT(*) FILTER (WHERE d.vencida > 0) AS jugadores_con_deuda_vencida
         FROM (SELECT ${exprDeuda('j')} AS total, ${exprDeuda('j', true)} AS vencida
               FROM public.jugador j WHERE j.activo) d`
      ),
    ]);

    const totalIngresos = parseFloat(totales.total_ingresos);
    const totalCobros = parseFloat(totales.total_cobros);
    const totalGastos = parseFloat(totales.total_gastos);

    return respuestaExito(res, {
      periodo: { mes: mesSel, anio: anioSel },
      ingresos: {
        total_ingresos: totalIngresos,
        cantidad_ingresos: parseInt(totales.cantidad_ingresos),
        total_cobros: totalCobros,
        cantidad_cobros: parseInt(totales.cantidad_cobros),
        total_otros: totalIngresos - totalCobros,
      },
      egresos: {
        total_gastos: totalGastos,
        cantidad_gastos: parseInt(totales.cantidad_gastos),
      },
      balance: totalIngresos - totalGastos,
      categorias: categoriasRows,
      deudas: {
        pendiente: parseFloat(deudas.pendiente),
        vencida: parseFloat(deudas.vencida),
        jugadores_con_deuda_vencida: parseInt(deudas.jugadores_con_deuda_vencida),
      },
    }, 'Resumen financiero obtenido correctamente.');
  } catch (error) {
    console.error('[gasto.controller] obtenerResumen error:', error);
    return respuestaError(res, 'Error al obtener el resumen.', 500, error.message);
  }
};

// POST /api/gastos — Crear un movimiento (INGRESO o EGRESO)
const crear = async (req, res) => {
  try {
    const { monto, fecha_gasto, tipo, metodo_pago, comprobante_url } = req.body;
    // categoria = motivo (texto libre, obligatorio); concepto = detalle (opcional, si falta se usa el motivo)
    const categoria = textoONull(req.body.categoria);
    const concepto = textoONull(req.body.concepto) || categoria;
    const idJugador = req.body.id_jugador ? parseInt(req.body.id_jugador, 10) : null;
    if (!categoria) return respuestaError(res, 'Escribí el motivo del movimiento.', 400);
    if (categoria.toLowerCase() === CATEGORIA_CUOTA_ANTERIOR.toLowerCase()) {
      return respuestaError(res, 'Las cuotas se cobran desde Cuotas y deudas, con el botón Cobrar.', 400);
    }
    if (idJugador && !(await jugadorExiste(idJugador))) return respuestaError(res, 'Jugador no encontrado.', 404);

    const tipoNormalizado = (tipo && tipo.toUpperCase() === 'INGRESO') ? 'INGRESO' : 'EGRESO';
    const aviso = await avisoDeudaPendiente(tipoNormalizado, idJugador, categoria);
    if (aviso) return respuestaError(res, aviso, 409);

    const { rows } = await query(
      `INSERT INTO public.gasto_club (concepto, monto, fecha_gasto, categoria, tipo, metodo_pago, comprobante_url, id_jugador)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        concepto.slice(0, 255),
        parseFloat(monto),
        fecha_gasto ? new Date(fecha_gasto) : new Date(),
        categoria,
        tipoNormalizado,
        metodo_pago || 'Efectivo',
        comprobante_url || null,
        idJugador,
      ]
    );

    const accionMsg = tipoNormalizado === 'INGRESO' ? 'Entrada del club registrada' : 'Gasto registrado';
    return respuestaExito(res, rows[0], `${accionMsg} exitosamente.`, 201);
  } catch (error) {
    console.error('[gasto.controller] crear error:', error);
    return respuestaError(res, 'Error al registrar el movimiento financiero.', 500, error.message);
  }
};

// PUT /api/gastos/:id — Actualizar un movimiento
const actualizar = async (req, res) => {
  try {
    const { id } = req.params;
    const { monto, fecha_gasto, tipo, metodo_pago, comprobante_url } = req.body;
    const categoria = textoONull(req.body.categoria);
    const concepto = req.body.concepto === undefined ? undefined : textoONull(req.body.concepto);
    const cambiaJugador = Object.prototype.hasOwnProperty.call(req.body, 'id_jugador');
    const idJugadorNuevo = req.body.id_jugador ? parseInt(req.body.id_jugador, 10) : null;

    const { rows: actuales } = await query(
      `SELECT * FROM public.gasto_club WHERE id_gasto = $1 AND activo = TRUE`,
      [id]
    );
    if (actuales.length === 0) return respuestaError(res, 'Movimiento no encontrado.', 404);
    const actual = actuales[0];
    if (actual.id_pago || actual.id_cuota || actual.categoria === CATEGORIA_CUOTA_ANTERIOR) {
      return respuestaError(res, 'Un cobro a un jugador no se edita: anulalo y registrá el cobro correcto desde Cuotas y deudas.', 409);
    }
    if (req.body.categoria !== undefined && !categoria) return respuestaError(res, 'El motivo no puede quedar vacío.', 400);
    if (cambiaJugador && idJugadorNuevo && !(await jugadorExiste(idJugadorNuevo))) return respuestaError(res, 'Jugador no encontrado.', 404);

    const tipoNormalizado = tipo ? (tipo.toUpperCase() === 'INGRESO' ? 'INGRESO' : 'EGRESO') : null;
    const aviso = await avisoDeudaPendiente(
      tipoNormalizado || actual.tipo,
      cambiaJugador ? idJugadorNuevo : actual.id_jugador,
      categoria || actual.categoria
    );
    if (aviso) return respuestaError(res, aviso, 409);

    const { rows } = await query(
      `UPDATE public.gasto_club
       SET concepto        = COALESCE($1, concepto),
           monto           = COALESCE($2, monto),
           fecha_gasto     = COALESCE($3, fecha_gasto),
           categoria       = COALESCE($4, categoria),
           tipo            = COALESCE($5, tipo),
           metodo_pago     = COALESCE($6, metodo_pago),
           comprobante_url = COALESCE($7, comprobante_url),
           id_jugador      = CASE WHEN $9::boolean THEN $10::bigint ELSE id_jugador END
       WHERE id_gasto = $8 AND activo = TRUE
       RETURNING *`,
      [
        concepto === undefined ? null : (concepto || categoria || actual.categoria),
        monto ? parseFloat(monto) : null,
        fecha_gasto ? new Date(fecha_gasto) : null,
        categoria,
        tipoNormalizado,
        metodo_pago,
        comprobante_url,
        id,
        cambiaJugador,
        idJugadorNuevo,
      ]
    );

    if (rows.length === 0) return respuestaError(res, 'Movimiento no encontrado.', 404);
    return respuestaExito(res, rows[0], 'Movimiento actualizado correctamente.');
  } catch (error) {
    console.error('[gasto.controller] actualizar error:', error);
    return respuestaError(res, 'Error al actualizar el movimiento.', 500, error.message);
  }
};

// POST /api/gastos/:id/anular — Da de baja un movimiento dejando registro de quién, cuándo y por qué.
// Si es el cobro de una deuda, anula también el pago: la deuda del jugador vuelve a tener saldo.
const anular = async (req, res) => {
  try {
    const { id } = req.params;
    const motivo = String(req.body?.motivo ?? '').trim();
    if (!motivo) return respuestaError(res, 'El motivo de la anulación es obligatorio.', 400);

    const resultado = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM public.gasto_club WHERE id_gasto = $1 AND activo = TRUE FOR UPDATE`,
        [id]
      );
      if (rows.length === 0) return { codigo: 404 };
      const movimiento = rows[0];

      if (movimiento.id_pago) {
        // anularPago da de baja el pago y este mismo movimiento, con el mismo motivo
        await anularPago(client, movimiento.id_pago, motivo, req.usuario.id);
        return { codigo: 200, esCobro: true };
      }

      await client.query(
        `UPDATE public.gasto_club
         SET activo = FALSE, motivo_anulacion = $1, anulado_por = $2, fecha_anulacion = NOW()
         WHERE id_gasto = $3`,
        [motivo, req.usuario.id, id]
      );
      return { codigo: 200, esCobro: false };
    });

    if (resultado.codigo === 404) return respuestaError(res, 'Movimiento no encontrado.', 404);
    return respuestaExito(
      res,
      null,
      resultado.esCobro
        ? 'Cobro anulado. La deuda del jugador vuelve a tener saldo.'
        : 'Movimiento anulado correctamente.'
    );
  } catch (error) {
    console.error('[gasto.controller] anular error:', error);
    return respuestaError(res, 'Error al anular el movimiento.', 500, error.message);
  }
};

module.exports = { obtenerTodos, obtenerCategorias, obtenerBalance, obtenerResumen, crear, actualizar, anular };
