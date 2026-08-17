const BASE = import.meta.env.VITE_API_URL || '';

async function json(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error((data && (data.error || data.detail)) || `HTTP ${res.status}`);
    err.code = data && data.error;
    err.detail = data && data.detail;
    throw err;
  }
  return data;
}

export const api = {
  status: () => json('/api/status'),
  mood: (days = 30) => json(`/api/mood?days=${days}`),
  reports: (limit = 20) => json(`/api/reports?limit=${limit}`),
  forecast: () => json('/api/forecast'),
  forecastSummary: () => json('/api/forecast/summary'),
  log: (limit = 100) => json(`/api/log?limit=${limit}`),
  alerts: (limit = 30) => json(`/api/alerts?limit=${limit}`),
  chat: (message) => json('/api/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  ping: () => json('/api/webhook/ping', { method: 'POST', body: '{}' })
};