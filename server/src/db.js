import pg from 'pg';
import { config } from './config.js';

let pool = null;

export function getPool() {
  if (pool) return pool;
  const opts = config.db.connectionString
    ? { connectionString: config.db.connectionString, ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined }
    : {
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.database,
        ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined
      };
  pool = new pg.Pool(opts);
  pool.on('error', () => {});
  return pool;
}

export function quoteIdent(name) {
  return '"' + String(name).replace(/"/g, '""') + '"';
}

export async function checkDb() {
  try {
    await getPool().query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}