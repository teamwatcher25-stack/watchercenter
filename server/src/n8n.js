import { config } from './config.js';

export async function postToN8n(payload) {
  const url = config.n8n.webhookUrl;
  if (!url) return { ok: false, reason: 'NO_WEBHOOK_URL', status: 0, body: null };
  const headers = { 'Content-Type': 'application/json' };
  if (config.n8n.authToken) headers[config.n8n.authHeader] = config.n8n.authToken;
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
  } catch (err) {
    return { ok: false, reason: 'UNREACHABLE', detail: String(err.message || err), status: 0, body: null };
  }
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { ok: res.ok, status: res.status, reason: res.ok ? null : 'HTTP_' + res.status, body };
}