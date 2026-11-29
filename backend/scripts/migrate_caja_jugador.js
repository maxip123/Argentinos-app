/**
 * Caja con jugador opcional.
 * - gasto_club.id_jugador: el jugador al que corresponde una entrada o salida (seguro, devolución, viático...).
 * - Los ingresos que ya vienen de cobros (id_pago) se completan con el jugador de su deuda.
 * Es idempotente. Uso: node scripts/migrate_caja_jugador.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { getPool } = require('../config/db');

const migration = `
ALTER TABLE public.gasto_club ADD COLUMN IF NOT EXISTS id_jugador BIGINT REFERENCES public.jugador(id_jugador);
CREATE INDEX IF NOT EXISTS idx_gasto_jugador ON public.gasto_club(id_jugador) WHERE id_jugador IS NOT NULL;
`;

async function main() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(migration);
    const { rowCount } = await client.query(
      `UPDATE public.gasto_club g SET id_jugador = c.id_jugador
       FROM public.pago_cargo p JOIN public.cargo_jugador c ON c.id_cargo = p.id_cargo
       WHERE g.id_pago = p.id_pago AND g.id_jugador IS NULL`
    );
    await client.query('COMMIT');
    console.log(`Migración aplicada. Cobros de caja vinculados a su jugador: ${rowCount}.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error en la migración:', err.message);
  process.exit(1);
});
