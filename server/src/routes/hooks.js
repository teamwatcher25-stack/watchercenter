import { Router } from 'express';
import { config } from '../config.js';
import { handleChatReply, syncWebhookState } from '../chat.js';
import { insertAlert } from '../store.js';
import { broadcast } from '../ws.js';

export const hooksRouter = Router();

function hookTokenOk(req) {
  const token = config.n8n.hookToken;
  if (!token) return true;
  return (req.headers[config.n8n.hookAuthHeader] || '') === token;
}

hooksRouter.use((req, res, next) => {
  if (!hookTokenOk(req)) return res.status(401).json({ error: 'UNAUTHORIZED' });
  next();
});

hooksRouter.post('/inbound', async (req, res) => {
  const body = req.body || {};
  const refId = body.refId || body.ref_id;
  const reply = body.reply || body.message || String(body.text || '');
  if (!refId || !reply) return res.status(400).json({ error: 'MISSING_FIELDS' });
  const entry = await handleChatReply({ refId, reply, meta: body.meta || null });
  res.json({ ok: true, refId });
});

hooksRouter.post('/alerts', async (req, res) => {
  const body = req.body || {};
  const alert = await insertAlert({
    level: body.level || 'info',
    title: body.title || 'Alert',
    body: body.body || body.message || '',
    payload: body.payload ?? null
  });
  broadcast({ type: 'alert', alert });
  res.json({ ok: true, id: alert.id });
});

hooksRouter.post('/status', async (req, res) => {
  const body = req.body || {};
  syncWebhookState({ ok: body.webhook !== 'down' });
  broadcast({ type: 'webhook-status', webhook: body.webhook || 'up' });
  res.json({ ok: true });
});