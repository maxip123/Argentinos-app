# Finanzas simple

## Para qué

Que el tesorero del club maneje la plata sin manual y sin volver al Excel. El módulo tiene que hacer cuatro cosas: **cobrar cuotas**, **registrar entradas y salidas**, **buscar y filtrar**, y **cubrir lo que hoy lleva el Excel** (cobros por jugador y balance mensual del club).

Hoy los datos están bien guardados, pero la pantalla muestra demasiadas ideas juntas: conceptos, deudas, canje, "no corresponde", anular, planilla, caja y resumen. Hay dos lugares para cargar plata, y las categorías de la caja son fijas y genéricas (Cantina, Arbitraje…), no las del club.

## Decisiones del dueño

- Cuanto más simple, mejor: que se entienda sin manual.
- **Categorías libres:** el motivo de cada entrada o salida se escribe a mano, sin listas prehechas.
- **Jugador opcional:** cualquier entrada o salida se puede asociar a un jugador (seguro, devolución, viático), sin crear categorías nuevas.
- Las deudas tienen que decir claramente si están vencidas o no.
- Tiene que poder cumplir lo que hoy lleva el Excel.

## Lo que lleva el Excel y dónde queda

| Excel | Dónde queda |
|---|---|
| Cuota, inscripción, seguro, viaje, indumentaria por jugador, pagada o "debe" | Pestaña **Cuotas y deudas** |
| Método, n.º de operación, quién recibió | Al cobrar (ya existe) |
| "Subsidio", "Profe", bajas | "No corresponde" con motivo y fecha de baja (ya existe) |
| Sueldos del cuerpo técnico, inscripciones a la liga, obra, limpieza, viajes, venta de indumentaria, sponsor | Pestaña **Entradas y salidas**, con motivo libre |
| Balance por categoría y mes, con saldo mensual | Pestaña **Balance**, con descarga en Excel |
| Recargo por mora, plus viaje, rifas, deudas de años anteriores | Una deuda más del jugador, con el motivo que se escriba |

Quedan afuera hasta que el club los pida: presupuestos de obra, pedidos de indumentaria por talle y deudas de terceros que no son jugadores.

## Pantallas (tres pestañas, las mismas de hoy, simplificadas)

Cada pestaña lleva arriba una línea de ayuda corta.

### 1. Cuotas y deudas
Ayuda: "Lo que deben los jugadores. Tocá un jugador para ver sus deudas y cobrar."
- Una lista de jugadores con buscador (nombre o DNI) y filtros (equipo, estado: Debe vencido / Por vencer / Al día / Inactivo).
- Cada jugador ocupa una línea: **"Al día"**, **"Debe $60.000 vencido (2)"** o **"$30.000 por vencer"**.
- Botón **"Cargar cuota o deuda"**: a un jugador o a todo un equipo. El motivo se elige de los que ya existen o se escribe uno nuevo en el mismo campo, así que ya no hay una pantalla aparte de conceptos. "Es mensual" es una casilla.
- La planilla por equipo sigue como segunda vista de esta pestaña.
- **Al tocar un jugador:** ves sus deudas ordenadas (vencidas, después por vencer, después pagadas), cada una con un estado en palabras:
  - rojo: "Vencida hace 12 días";
  - naranja: "Pagada en parte: faltan $10.000";
  - gris: "Vence en 5 días";
  - verde: "Pagada el 05/03";
  - tachado: "No corresponde".
- Cada deuda impaga tiene el botón **Cobrar**. Canje, "No corresponde" y Anular van dentro de un botón **Más**.
- Debajo de las deudas, **"Otros movimientos"**: las entradas y salidas de la caja asociadas a ese jugador.

### 2. Entradas y salidas
Ayuda: "Toda la plata que entra o sale del club. Los cobros de cuotas aparecen solos."
- Botón **"Nuevo movimiento"** con un formulario corto:
  - Entra o Sale;
  - monto y fecha;
  - **Motivo**: texto libre, con sugerencias de los motivos ya usados (sin distinguir mayúsculas);
  - **Detalle** (opcional);
  - método de pago;
  - **Jugador** (opcional), con buscador.
- **Si el jugador debe algo**, el formulario muestra sus deudas pendientes con el estado y el botón **Cobrar**. Así una cuota se cobra desde acá y no se duplica.
- Si se escribe como motivo una deuda que ese jugador tiene pendiente, el sistema avisa: "Este jugador debe Seguro: cobralo con el botón Cobrar para que la deuda quede saldada", y no deja cargarlo suelto.
- **Lista de movimientos:**
  - filtros: buscador de texto, Entra/Sale, motivo, jugador y rango de fechas (desde/hasta);
  - cada movimiento lleva una etiqueta: **"Cobro"** (viene de una deuda) o **"Manual"**, y el jugador si tiene;
  - Anular queda dentro de **Más**, como hoy (solo Superadmin y Administrador).

### 3. Balance
Ayuda: "Cuánto entró y salió por motivo, mes a mes."
- Se elige el año.
- Una tabla con las filas de motivos de entrada y de salida, y las columnas de meses. Al pie: total de entradas, total de salidas, saldo del mes y saldo acumulado.
- Arriba van los números del mes actual (entró, salió, saldo, y lo que deben los jugadores), como hoy.
- Botón **"Descargar Excel"** (CSV que abre Excel).

## Cambios técnicos

- **Base de datos:**
  - `gasto_club.id_jugador BIGINT NULL REFERENCES jugador`, con índice (migración aditiva);
  - `gasto_club.categoria` sigue siendo el motivo, ahora libre (hoy lo limita una lista del front).
- **Backend:**
  - `POST/PUT /gastos` aceptan `id_jugador`. Si es un INGRESO con jugador y el motivo coincide (sin mayúsculas) con un concepto de una deuda pendiente de ese jugador, responde 409 con el aviso. El bloqueo de hoy, que rechaza cualquier motivo con nombre de concepto, se reemplaza por esta regla.
  - `GET /gastos` filtra también por `id_jugador` y devuelve `nombre_jugador` y si es cobro (`id_pago`).
  - `GET /gastos/categorias` devuelve los motivos usados, para las sugerencias.
  - `GET /gastos/balance?anio=` devuelve los totales por tipo, motivo y mes.
  - `GET /cobros/jugadores/:id/estado-cuenta` suma los otros movimientos del jugador.
  - `POST /cobros/cargos` acepta un concepto nuevo por nombre y lo crea en el momento.
- **Frontend:** reorganizar `FinanzasManager.jsx` y los modales de `cobros/` según las pantallas de arriba, sin rediseñar el estilo. La pantalla de conceptos sale del menú. Los estados de deuda se muestran en palabras, con la fecha de Argentina.

## Lo que no puede pasar

- Que una cuota quede cobrada dos veces, una en Cobros y otra suelta en la caja.
- Que se pierda trazabilidad: todo pago sigue saliendo de una deuda o es un movimiento manual con autor, y nada se borra.
- Que cambien los números del resumen ya cargados.

## Verificación

- Scripts contra la base dentro de una transacción revertida:
  - movimiento con jugador;
  - aviso cuando el jugador debe ese motivo;
  - suelto permitido si no lo debe;
  - filtros por jugador y fechas;
  - balance que suma igual que la caja;
  - deuda con concepto nuevo.
- Pantallas con la API simulada, en escritorio y a 375 px.
- Lint y build.
