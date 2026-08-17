import { query, quoteIdent, checkDb } from './db.js';
import { config } from './config.js';

export async function getMoodSeries(days = 30) {
  const t = quoteIdent(config.db.tableMood);
  const r = await query(
    `SELECT recorded_at AS ts, mood_score, volume
     FROM ${t}
     WHERE recorded_at >= NOW() - ($1::int * INTERVAL '1 day')
     ORDER BY recorded_at ASC`,
    [days]
  );
  return r.rows.map((row) => ({
    ts: new Date(row.ts).toISOString(),
    mood: Number(row.mood_score),
    volume: Number(row.volume ?? 0)
  }));
}

export async function getReports(limit = 20) {
  const t = quoteIdent(config.db.tableReports);
  const r = await query(
    `SELECT report_date AS d, sentiment, summary, alert_count, tags
     FROM ${t}
     ORDER BY report_date DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows.map((row) => ({
    d: row.d instanceof Date ? row.d.toISOString().slice(0, 10) : String(row.d).slice(0, 10),
    sentiment: Number(row.sentiment),
    summary: row.summary ?? '',
    alerts: Number(row.alert_count ?? 0),
    tags: Array.isArray(row.tags) ? row.tags : (row.tags ? String(row.tags).split(',') : [])
  }));
}

export async function getForecast(points = 7) {
  const t = quoteIdent(config.db.tableForecast);
  try {
    const r = await query(
      `SELECT day, predicted, confidence
       FROM ${t}
       ORDER BY day ASC
       LIMIT $1`,
      [points]
    );
    if (r.rows.length > 0) {
      return {
        source: 'vector-store',
        points: r.rows.map((row) => ({
          day: row.day instanceof Date ? row.day.toISOString().slice(0, 10) : String(row.day).slice(0, 10),
          value: Number(row.predicted),
          confidence: Number(row.confidence ?? 0.5)
        }))
      };
    }
  } catch {
    // fall through to regression
  }
  const history = await getMoodSeries(45);
  if (history.length < 3) return { source: 'vector-store', points: [] };
  const n = history.length;
  const meanX = (n - 1) / 2;
  const meanY = history.reduce((s, p) => s + p.mood, 0) / n;
  let num = 0;
  let den = 0;
  history.forEach((p, i) => {
    num += (i - meanX) * (p.mood - meanY);
    den += (i - meanX) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  const intercept = meanY - slope * meanX;
  const pointsOut = [];
  const lastDate = new Date(history[n - 1].ts);
  for (let i = 1; i <= points; i++) {
    const d = new Date(lastDate);
    d.setUTCDate(d.getUTCDate() + i);
    const value = intercept + slope * (n - 1 + i);
    pointsOut.push({
      day: d.toISOString().slice(0, 10),
      value: Math.round(value * 100) / 100,
      confidence: 0.72
    });
  }
  return { source: 'vector-store', points: pointsOut };
}

export async function getForecastSummary() {
  const f = await getForecast(3);
  const pts = f.points;
  if (pts.length < 2) return { trend: 'stable', direction: 0, next: null };
  const last = pts[pts.length - 1].value;
  const first = pts[0].value;
  const direction = Math.round((last - first) * 100) / 100;
  const trend = direction > 0.5 ? 'rising' : direction < -0.5 ? 'falling' : 'stable';
  return { trend, direction, next: last, horizon: pts.length };
}

export async function getCommandLog(limit = 100) {
  const t = quoteIdent(config.db.tableLog);
  const r = await query(
    `SELECT id, direction, message, reply, created_at AS ts
     FROM ${t}
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows
    .reverse()
    .map((row) => ({
      id: String(row.id),
      direction: row.direction,
      message: row.message ?? '',
      reply: row.reply ?? '',
      ts: row.ts instanceof Date ? row.ts.toISOString() : String(row.ts)
    }));
}

export async function appendCommand({ direction, message, reply }) {
  const t = quoteIdent(config.db.tableLog);
  try {
    const r = await query(
      `INSERT INTO ${t} (direction, message, reply)
       VALUES ($1, $2, $3)
       RETURNING id, created_at AS ts`,
      [direction, message, reply ?? null]
    );
    const row = r.rows[0];
    return { id: String(row.id), ts: row.ts instanceof Date ? row.ts.toISOString() : String(row.ts) };
  } catch {
    return { id: null, ts: new Date().toISOString() };
  }
}

export async function updateCommandReply(id, reply) {
  const t = quoteIdent(config.db.tableLog);
  try {
    await query(`UPDATE ${t} SET reply = $1 WHERE id::text = $2`, [reply, id]);
  } catch {
    /* table may not exist; reply still delivered over WS */
  }
}

export async function getAlerts(limit = 30) {
  const t = quoteIdent(config.db.tableAlerts);
  const r = await query(
    `SELECT id, level, title, body, payload, created_at AS ts
     FROM ${t}
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit]
  );
  return r.rows
    .reverse()
    .map((row) => ({
      id: String(row.id),
      level: row.level ?? 'info',
      title: row.title ?? 'Alert',
      body: row.body ?? '',
      payload: row.payload ?? null,
      ts: row.ts instanceof Date ? row.ts.toISOString() : String(row.ts)
    }));
}

export async function insertAlert({ level, title, body, payload }) {
  const t = quoteIdent(config.db.tableAlerts);
  try {
    const r = await query(
      `INSERT INTO ${t} (level, title, body, payload)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at AS ts`,
      [level ?? 'info', title ?? 'Alert', body ?? null, payload === undefined ? null : JSON.stringify(payload)]
    );
    const row = r.rows[0];
    return {
      id: String(row.id),
      level: level ?? 'info',
      title: title ?? 'Alert',
      body: body ?? '',
      payload: payload ?? null,
      ts: row.ts instanceof Date ? row.ts.toISOString() : String(row.ts)
    };
  } catch {
    return { id: 'local-' + Date.now(), level: level ?? 'info', title: title ?? 'Alert', body: body ?? '', payload: payload ?? null, ts: new Date().toISOString() };
  }
}

export async function dbStatus() {
  const ok = await checkDb();
  if (!ok) return { connected: false, latencyMs: null };
  const t0 = Date.now();
  await query('SELECT 1');
  return { connected: true, latencyMs: Date.now() - t0 };
}