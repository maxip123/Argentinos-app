# Finanzas simple: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que Finanzas se reduzca a tres pestañas claras (Cuotas y deudas, Entradas y salidas, Balance) que cubran lo que hoy lleva el Excel.

**Architecture:**
- **Caja:** `gasto_club` suma `id_jugador`, y el motivo (`categoria`) pasa a ser texto libre.
- **Backend:** agrega sugerencias de motivos, filtro por jugador, balance anual y los movimientos del jugador en su estado de cuenta.
- **Frontend:** reorganiza `FinanzasManager.jsx` y los modales de `cobros/` sin cambiar el estilo visual.

**Tech Stack:** Express 5 + pg (Supabase); React 19 + Vite + Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-11-29-finanzas-simple-design.md`

## Global Constraints

- Código, UI y mensajes en español; respuestas `{ ok, mensaje, data }`.
- Cambios de esquema aditivos e idempotentes: `backend/scripts/migrate_caja_jugador.js` y la sección 29 de `schema_supabase.sql` (local).
- Nada se borra: los movimientos y los pagos se anulan con motivo, autor y fecha, como hoy.
- Una deuda pendiente de un jugador no se puede cobrar como movimiento suelto: tiene que salir de **Cobrar**.
- "Hoy" es la fecha de Argentina (`HOY_AR` en el backend, `fechaClub()` en el front).
- UI: sin emojis, sin `window.confirm` ni `alert`, responsive a 375 px sin scroll horizontal, sin rediseñar el estilo.
- Pruebas: scripts en el scratchpad contra la base dentro de BEGIN…ROLLBACK, con el arnés `harness_cruces.js` (sirve igual para cualquier endpoint). La UI se prueba con una página temporal y la API simulada. No usar el puerto 5173.
- No commitear ni pushear sin el OK del dueño.

## Review Focus

1. **Motivo escrito con otras mayúsculas o espacios ("seguro ", "SEGURO") que coincide con una deuda pendiente:** igual tiene que avisar. Lo prueba la Task 1 (`motivo_insensible`).
2. **Ingreso con jugador y motivo de un concepto que el jugador ya pagó (sin deuda pendiente):** se permite. Lo prueba la Task 1 (`concepto_sin_deuda_permitido`).
3. **Balance de un año sin movimientos:** devuelve filas vacías y saldos 0, sin error. Lo prueba la Task 2 (`balance_vacio`).
4. **Movimientos anulados:** no suman en el balance ni en "Otros movimientos". Lo prueba la Task 2 (`balance_ignora_anulados`).
5. **Deuda que vence hoy:** se muestra "Vence hoy", no "Vencida". Lo prueba la Task 3 (`vence_hoy`).

---

### Task 1: Caja con motivo libre y jugador

**Files:**
- Create: `backend/scripts/migrate_caja_jugador.js`
- Modify: `schema_supabase.sql` (sección 29), `backend/controllers/gasto.controller.js`, `backend/routes/gasto.routes.js`, `backend/controllers/cobro.controller.js` (`registrarPago`), `backend/scripts/seed_demo.js` (los ingresos de cobros llevan `id_jugador`)
- Test (scratchpad): `test_f1_caja.js`

**Interfaces:**
- Produces:
  - `gasto_club.id_jugador BIGINT NULL REFERENCES jugador(id_jugador)`, más `idx_gasto_jugador`. La migración completa `id_jugador` de los ingresos con `id_pago` existentes (pago → cargo → jugador).
  - `POST /gastos` y `PUT /gastos/:id` aceptan:
    - `categoria`: el motivo, obligatorio, texto libre de hasta 50 caracteres, con espacios recortados;
    - `concepto`: el detalle, opcional; si viene vacío, se guarda el motivo;
    - `id_jugador`: opcional.
  - Regla nueva: si el movimiento es INGRESO con `id_jugador`, y el jugador tiene una deuda con saldo > 0, no anulada, que no está marcada "no corresponde" y cuyo concepto coincide con el motivo (`lower(trim())`), responde **409** con el mensaje: `"<Apellido Nombre> debe <Concepto>: cobralo con el botón Cobrar para que la deuda quede saldada."`. Sin esa coincidencia, se permite. Esta regla reemplaza el bloqueo actual por nombre de concepto (`esCategoriaDeCobro`), que se quita salvo para la categoría vieja `'Cuota Socio'`.
  - `PUT` sigue sin dejar editar movimientos con `id_pago` (409).
  - `GET /gastos` acepta además `id_jugador` y devuelve en cada movimiento `nombre_jugador` ("Apellido, Nombre" o null) y `es_cobro` (booleano, `id_pago IS NOT NULL`). `q` busca también en `categoria`.
  - `GET /gastos/categorias?tipo=` devuelve los motivos usados en movimientos activos, distintos sin distinguir mayúsculas, ordenados por uso: `[{ categoria, tipo, usos }]`.
  - `registrarPago` guarda `id_jugador` en el ingreso que crea.

- [ ] **Step 1: Escribir `test_f1_caja.js`** con el arnés (token tes = Tesorero, admin = Administrador):
  - `crear_con_jugador`: POST `{ tipo:'INGRESO', categoria:'Venta indumentaria', monto:'5000', id_jugador }` → 201, `id_jugador`, y `concepto` igual al motivo.
  - `motivo_obligatorio`: POST sin categoria → 400 o 422.
  - `deuda_pendiente_bloquea`: con una deuda de concepto "Seguro" pendiente, POST ingreso `categoria:'Seguro'` con ese jugador → 409 con "cobralo".
  - `motivo_insensible`: la misma con `' seguro '` → 409.
  - `concepto_sin_deuda_permitido`: ingreso `'Seguro'` para otro jugador sin deuda → 201.
  - `egreso_con_jugador_permitido`: EGRESO `'Seguro'` con el jugador que debe → 201 (la regla es solo para ingresos).
  - `filtro_jugador`: GET `?id_jugador=` devuelve solo los suyos, con `nombre_jugador` y `es_cobro` false.
  - `cobro_lleva_jugador`: cobrar una deuda por `/cobros/cargos/:id/pagos` → el movimiento de caja tiene `id_jugador` y aparece con `es_cobro` true en el filtro.
  - `categorias_sugeridas`: después de crear "Sponsor EDET" dos veces y "sponsor edet" una → GET `/gastos/categorias?tipo=INGRESO` la incluye una sola vez con `usos` 3.
  - `q_busca_motivo`: GET `?q=EDET` la encuentra.
- [ ] **Step 2: Correr.** Esperado: FAIL.
- [ ] **Step 3: Escribir la migración, aplicarla** (`node scripts/migrate_caja_jugador.js`, aditiva) **e implementar** los cambios del bloque Interfaces. La ruta `GET /categorias` va antes de cualquier ruta con `/:id`.
- [ ] **Step 4: Correr.** Esperado: PASS. Correr también la suite de cruces y `test_padron_pagos.js`: siguen en PASS.

### Task 2: Balance anual y movimientos del jugador

**Files:**
- Modify: `backend/controllers/gasto.controller.js` (`obtenerBalance`), `backend/routes/gasto.routes.js`, `backend/controllers/cobro.controller.js` (`estadoCuenta`), `backend/utils/deudas.js` (`sqlDeudaJugador` agrega `deudas_vencidas`, la cantidad de deudas vencidas con saldo)
- Test (scratchpad): `test_f2_balance.js`

**Interfaces:**
- Produces:
  - `GET /gastos/balance?anio=2026` → `{ anio, filas: [{ tipo, categoria, meses: number[12], total }], totales: { ingresos: number[12], egresos: number[12], saldo: number[12], acumulado: number[12] } }`.
    - Solo movimientos activos.
    - El mes sale de la fecha de Argentina (`fecha_gasto AT TIME ZONE 'America/Argentina/Buenos_Aires'`).
    - Las filas se agrupan por tipo y por `lower(trim(categoria))`, y muestran la escritura más usada.
    - Primero van los ingresos y después los egresos, cada grupo ordenado por total descendente.
  - `estadoCuenta` agrega `otros_movimientos`: los movimientos de caja activos del jugador **sin** `id_pago` (`id_gasto`, `tipo`, `categoria`, `concepto`, `monto`, `fecha_gasto`, `metodo_pago`), ordenados por fecha descendente.
  - `sqlDeudaJugador` devuelve además `deudas_vencidas` (entero).

- [ ] **Step 1: Escribir `test_f2_balance.js`:**
  - `balance_suma_caja`: con movimientos creados en marzo y abril de 2031 (año sin datos), los totales por mes y el saldo acumulado coinciden con la suma de los montos.
  - `balance_agrupa_motivo`: "Obra" y "obra " quedan en una sola fila.
  - `balance_ignora_anulados`: un movimiento anulado no suma.
  - `balance_vacio`: el año 2032 devuelve `filas: []` y totales en 0.
  - `balance_mes_argentina`: un movimiento con fecha `2031-05-01T01:00:00Z` (30 de abril en Argentina) cae en abril.
  - `estado_cuenta_otros`: un ingreso suelto con jugador aparece en `otros_movimientos`; un cobro no aparece ahí.
  - `deudas_vencidas_cuenta`: un jugador con dos deudas vencidas devuelve `deudas_vencidas` 2 en `GET /jugadores?q=`.
- [ ] **Step 2: Correr.** Esperado: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr.** Esperado: PASS. Correr de nuevo Task 1: PASS.

### Task 3: Utilidades del frontend

**Files:**
- Modify: `frontend/src/utils/cobros.js`
- Test (scratchpad): `test_f3_utils.mjs`

**Interfaces:**
- Produces:
  - `estadoDeuda(cargo, hoy = fechaClub()) -> { texto, clase, orden }`, con `cargo` como lo devuelve el estado de cuenta (`estado`, `saldo`, `pagado`, `fecha_vencimiento`, `no_corresponde`, `pagos`). Textos:
    - "No corresponde";
    - "Pagada el DD/MM" (fecha del último pago activo; si salió por canje, "Pagada (canje) el DD/MM");
    - "Pagada en parte: faltan $X" y, si además está vencida, " · vencida";
    - "Vencida hace N días" / "Vencida hace 1 día";
    - "Vence hoy";
    - "Vence mañana";
    - "Vence en N días" (hasta 30);
    - "Vence el DD/MM" (más de 30).

    `orden`: 0 vencida (también la parcial vencida), 1 parcial o por vencer, 2 pagada, 3 no corresponde. `clase`: las clases de color de `COLOR_ESTADO_DEUDA`.
  - `resumenDeudaJugador(j)`: el texto pasa a ser "Debe $X vencido (N)" con N = `deudas_vencidas`, "$X por vencer" o "Al día".
  - `balanceACsv(balance) -> string`: separador `;`, encabezado `Tipo;Motivo;Ene;…;Dic;Total`, una fila por motivo, y al final las filas de total de entradas, total de salidas, saldo y acumulado. Números sin separador de miles y con coma decimal.

- [ ] **Step 1: Escribir `test_f3_utils.mjs`:**
  - `vencida_hace`, `vence_hoy`, `vence_manana`, `vence_en`, `vence_el`, `pagada_el`, `pagada_canje`, `parcial`, `parcial_vencida`, `no_corresponde`, con fechas fijas pasando `hoy`.
  - `orden`: las vencidas antes que las por vencer, y estas antes que las pagadas.
  - `resumen_debe`: con `deuda_vencida` 60000 y `deudas_vencidas` 2 → "Debe $ 60.000 vencido (2)".
  - `csv`: la primera línea del encabezado y la línea de saldo de un balance chico.
- [ ] **Step 2: Correr.** Esperado: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr.** Esperado: PASS.

### Task 4: Pestaña Entradas y salidas

**Files:**
- Modify: `frontend/src/components/admin/FinanzasManager.jsx` (pestaña de caja y modal de movimiento)
- Create: `frontend/src/components/admin/cobros/BuscadorJugador.jsx` (input con búsqueda en `/jugadores?solo_club=true&q=`, devuelve `{ id_jugador, nombre, apellido }` o null)
- Temporal: `frontend/prueba-finanzas.html` y `frontend/src/prueba-finanzas.jsx`

**Interfaces:**
- Consumes: Task 1 (`/gastos` con `id_jugador`, `/gastos/categorias`, el 409) y Task 3 (`estadoDeuda`).
- Pestaña "Entradas y salidas", con la línea de ayuda de la spec.
- **Modal "Nuevo movimiento":**
  - Entra/Sale, como dos botones grandes;
  - Monto, Fecha y Método;
  - **Motivo**: `<input list>` con las sugerencias de `/gastos/categorias?tipo=`;
  - **Detalle**, opcional;
  - **Jugador**, con `BuscadorJugador`, opcional.
  - Con jugador elegido y Entra, el modal pide `/cobros/jugadores/:id/estado-cuenta` y lista las deudas con saldo, con `estadoDeuda` y un botón **Cobrar** que abre `EstadoCuentaModal` de ese jugador. Si no tiene deudas pendientes, no muestra nada.
  - Si el POST devuelve 409, el mensaje aparece en el modal.
- **Filtros:** texto, Entra/Sale/Anulados, motivo (`<input list>` con las mismas sugerencias), jugador (`BuscadorJugador`) y Desde/Hasta (`type=date`).
- **Lista de movimientos:** cada uno muestra una etiqueta "Cobro" o "Manual" y el nombre del jugador si tiene. Editar sigue igual: solo los manuales. Anular dentro de "Más", visible solo para Superadmin y Administrador.
- Se quitan `CATEGORIAS_ENTRADA` y `CATEGORIAS_GASTO`.

- [ ] **Step 1: Crear la página temporal** con la API simulada, que monte `FinanzasManager` en la pestaña de caja.
- [ ] **Step 2: Verificar que hoy falla:** el motivo es un `<select>` fijo y no hay campo de jugador.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verificar en el navegador**, en escritorio y a 375 px:
  - el POST lleva `categoria` libre, `concepto` e `id_jugador`;
  - con jugador que debe, se listan sus deudas con "Vencida hace…" y Cobrar abre su estado de cuenta;
  - un 409 se muestra en el modal;
  - los filtros mandan `id_jugador`, `desde` y `hasta`;
  - aparecen las etiquetas Cobro/Manual;
  - no hay scroll horizontal.

### Task 5: Pestaña Cuotas y deudas

**Files:**
- Modify: `frontend/src/components/admin/FinanzasManager.jsx` (pestaña de cobros), `frontend/src/components/admin/cobros/EstadoCuentaModal.jsx`, `frontend/src/components/admin/cobros/CargarDeudaModal.jsx`
- Delete: `frontend/src/components/admin/cobros/ConceptosModal.jsx` y su botón

**Interfaces:**
- Consumes: Task 2 (`otros_movimientos`, `deudas_vencidas`) y Task 3 (`estadoDeuda`, `resumenDeudaJugador`).
- Pestaña "Cuotas y deudas", con su línea de ayuda. Cada jugador muestra una línea de `resumenDeudaJugador`. El botón principal pasa a ser **"Cargar cuota o deuda"**.
- `CargarDeudaModal`:
  - el concepto es un `<input list>` con los conceptos existentes;
  - si el nombre escrito no existe, al guardar primero hace `POST /cobros/conceptos { nombre, es_mensual, monto_sugerido }` y usa el `id_concepto` devuelto;
  - "Es cuota mensual" es una casilla que se completa sola con el concepto elegido y queda editable solo si el concepto es nuevo.
- `EstadoCuentaModal`:
  - las deudas van ordenadas por `estadoDeuda().orden` y después por vencimiento;
  - en lugar de la etiqueta de estado y el "Vence dd/mm" se muestra el texto de `estadoDeuda`;
  - Cobrar queda a la vista;
  - Canje (un método dentro del cobro, como hoy), "No corresponde" y Anular pago van dentro de un botón **Más**;
  - al final, una sección **"Otros movimientos"** con `otros_movimientos` (fecha, Entra/Sale, motivo, monto), si hay alguno.

- [ ] **Step 1: Extender la página temporal** para montar la pestaña de cobros y `EstadoCuentaModal` con deudas en los cinco estados.
- [ ] **Step 2: Verificar que hoy falla:** se ven las etiquetas viejas "VENCIDA" y "PENDIENTE".
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verificar en el navegador**, en escritorio y a 375 px:
  - el orden y los textos de los cinco estados;
  - "Más" despliega No corresponde y Anular;
  - aparece la sección "Otros movimientos";
  - cargar una deuda con un concepto nuevo hace primero el POST del concepto y después el de la deuda;
  - el botón de conceptos ya no existe.

### Task 6: Pestaña Balance y cierre

**Files:**
- Modify: `frontend/src/components/admin/FinanzasManager.jsx` (pestaña de resumen), `CLAUDE.md` (local), `README.md`

**Interfaces:**
- Consumes: Task 2 (`/gastos/balance`) y Task 3 (`balanceACsv`).
- La pestaña "Balance", con su línea de ayuda, tiene:
  - las tarjetas del mes que ya existen (entró, salió, saldo, lo que deben los jugadores);
  - debajo, un selector de año;
  - la tabla de motivos por mes, con scroll horizontal **dentro** de la tabla y la primera columna fija, como la planilla por equipo;
  - el pie con total de entradas, total de salidas, saldo y acumulado;
  - un botón **"Descargar Excel"** que baja `balance-<anio>.csv` con un BOM UTF-8 al principio, para que Excel lea bien los acentos.
- Documentación: en CLAUDE.md, la sección Finanzas explica el motivo libre, `id_jugador`, la regla del 409 y el balance. El README actualiza la descripción de Finanzas.

- [ ] **Step 1: Extender la página temporal** con un balance simulado de dos motivos.
- [ ] **Step 2: Verificar que hoy falla:** no hay tabla anual.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verificar en el navegador:**
  - la tabla, los totales y que el botón genera el CSV (interceptando la creación del Blob);
  - a 375 px la página no tiene scroll horizontal.
- [ ] **Step 5:**
  - correr las pruebas de las Tasks 1 a 3, la suite de cruces y `test_padron_pagos.js`;
  - `npm run lint` (sin avisos nuevos) y `npm run build`;
  - borrar las páginas temporales;
  - confirmar que no quedaron restos de las pruebas en la base;
  - pedir el OK para commitear.
