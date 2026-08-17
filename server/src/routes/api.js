import { Router } from 'express';
import {
  getMoodSeries,
  getReports,
  getForecast,
  getForecastSummary,
  getCommandLog,
  getAlerts,
  dbStatus
} from '../store.js';
import { sendCommand, webhookHealth } from '../chat.js';
import { getClients } from '../ws.js';
import { postToN8n } from '../n8n.js';
import { config } from '../config.js';

export const apiRouter = Router();

apiRouter.get('/status', async (_req, res) => {
  const db = await dbStatus();
  const webhook = webhookHealth();
  res.json({
    agent: config.agentName,
    db,
    webhook,
    clients: getClients(),
    now: new Date().toISOString()
  });
});

apiRouter.post('/webhook/ping', async (_req, res) => {
  const r = await postToN8n({ type: 'ping', ts: Date.now(), channel: 'command-center' });
  res.json({ ok: r.ok, reason: r.reason, status: r.status, body: r.body });
});

apiRouter.get('/mood', async (req, res) => {
  try {
    res.json(await getMoodSeries(Number(req.query.days || 30)));
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.get('/reports', async (req, res) => {
  try {
    res.json(await getReports(Number(req.query.limit || 20)));
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.get('/forecast', async (_req, res) => {
  try {
    res.json(await getForecast());
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.get('/forecast/summary', async (_req, res) => {
  try {
    res.json(await getForecastSummary());
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.get('/log', async (req, res) => {
  try {
    res.json(await getCommandLog(Number(req.query.limit || 100)));
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.get('/alerts', async (req, res) => {
  try {
    res.json(await getAlerts(Number(req.query.limit || 30)));
  } catch (err) {
    res.status(500).json({ error: 'DB_ERROR', detail: String(err.message || err) });
  }
});

apiRouter.post('/chat', async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(400).json({ error: 'EMPTY_MESSAGE' });
  const out = await sendCommand(message);
  res.status(out.ok ? 200 : 502).json(out);
});