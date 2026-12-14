import pg from 'pg';
import { readFile } from 'node:fs/promises';
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const q = (sql, args) => db.query(sql, args);
export async function initializeDatabase() { await q(await readFile(new URL('./schema.sql', import.meta.url), 'utf8')); }
export async function tx(fn) { const c = await db.connect(); try {
    await c.query('BEGIN');
    const v = await fn(c);
    await c.query('COMMIT');
    return v;
}
catch (e) {
    await c.query('ROLLBACK');
    throw e;
}
finally {
    c.release();
} }
export async function lock(c, user) { await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [user]); }
