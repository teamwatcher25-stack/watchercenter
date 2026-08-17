import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import http from 'node:http';
import { config } from './config.js';
import { attachWebSocket } from './ws.js';
import { apiRouter } from './routes/api.js';
import { hooksRouter } from './routes/hooks.js';
import { checkDb } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);
app.use('/api/hooks', hooksRouter);

app.get('/health', (_req, res) => res.json({ ok: true, agent: config.agentName }));

const dist = path.resolve(__dirname, '..', '..', 'web', 'dist');
app.use(express.static(dist));
app.get(/^\/(?!api|health).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const server = http.createServer(app);
attachWebSocket(server);

server.listen(config.port, async () => {
  const dbOk = await checkDb();
  console.log(`[watcher] Command Center server on http://localhost:${config.port}`);
  console.log(`[watcher] PostgreSQL: ${dbOk ? 'CONNECTED' : 'OFFLINE (check server/.env)'}`);
  console.log(`[watcher] n8n webhook: ${config.n8n.webhookUrl ? 'CONFIGURED' : 'NOT SET (check server/.env)'}`);
});