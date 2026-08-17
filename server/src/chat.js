import crypto from 'node:crypto';
import { config } from './config.js';
import { postToN8n } from './n8n.js';
import { appendCommand, updateCommandReply } from './store.js';
import { broadcast } from './ws.js';

const pending = new Map();

export function syncWebhookState({ ok }) {
  if (ok) lastOk = Date.now();
  return lastOk;
}

let lastOk = 0;

export function webhookHealth() {
  return {
    configured: Boolean(config.n8n.webhookUrl),
    url: config.n8n.webhookUrl,
    lastOk: lastOk || null
  };
}

export async function sendCommand(message) {
  const refId = crypto.randomUUID();
  const base = config.n8n.postbackUrl;
  const postbackUrl = `${base}${config.n8n.replyPath}`;
  const res = await postToN8n({
    refId,
    message,
    channel: 'command-center',
    postbackUrl,
    agent: config.agentName
  });
  if (res.ok) lastOk = Date.now();

  const { id, ts } = await appendCommand({ direction: 'out', message });
  const entry = {
    refId,
    id,
    message,
    ts: (ts ? new Date(ts).toISOString() : new Date().toISOString())
  };

  if (res.ok && res.body && res.body.reply) {
    entry.reply = res.body.reply;
    if (entry.id) await updateCommandReply(entry.id, entry.reply);
    broadcast({ type: 'chat-reply', refId, ...entry });
    return { ok: true, ...entry };
  }

  if (res.ok) {
    pending.set(refId, entry);
    broadcast({ type: 'chat-pending', refId });
    return { ok: true, refId, message, id: entry.id, ts: entry.ts, status: 'queued' };
  }

  entry.status = 'failed';
  broadcast({ type: 'chat-failed', refId, reason: res.reason });
  return { ok: false, reason: res.reason, detail: res.detail || null, refId };
}

export async function handleChatReply({ refId, reply, meta }) {
  const ts = new Date().toISOString();
  const entry = pending.get(refId);
  if (entry) {
    entry.reply = reply;
    entry.ts = entry.ts || ts;
    pending.delete(refId);
    if (entry.id) await updateCommandReply(entry.id, reply);
    broadcast({ type: 'chat-reply', refId, message: entry.message, reply, ts: entry.ts, meta: meta || null });
    return entry;
  }
  broadcast({ type: 'chat-reply', refId, reply, ts, meta: meta || null });
  return null;
}