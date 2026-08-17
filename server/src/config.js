import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const bool = (v, d = false) => (v === undefined ? d : String(v).toLowerCase() === 'true');

export const config = {
  port: Number(process.env.PORT || 4000),

  db: {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
    database: process.env.PGDATABASE || 'watcher',
    connectionString: process.env.DATABASE_URL || null,
    ssl: bool(process.env.PGSSL),
    tableMood: process.env.DBTABLE_MOOD || 'mood_trends',
    tableReports: process.env.DBTABLE_REPORTS || 'daily_reports',
    tableLog: process.env.DBTABLE_LOG || 'command_log',
    tableAlerts: process.env.DBTABLE_ALERTS || 'alerts',
    tableForecast: process.env.DBTABLE_FORECAST || 'forecast_snapshot'
  },

  n8n: {
    webhookUrl: process.env.N8N_WEBHOOK_URL || '',
    authHeader: process.env.N8N_AUTH_HEADER || 'X-Watcher-Key',
    authToken: process.env.N8N_AUTH_TOKEN || '',
    replyPath: process.env.N8N_REPLY_PATH || '/api/hooks/inbound',
    postbackUrl: process.env.N8N_POSTBACK_URL || '',
    hookAuthHeader: process.env.N8N_HOOK_AUTH_HEADER || 'x-watcher-hook',
    hookToken: process.env.N8N_HOOK_TOKEN || ''
  },

  agentName: process.env.AGENT_NAME || 'Watcher Team',
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 5000)
};