let socket = null;
const listeners = new Set();
let retryTimer = null;

function socketUrl() {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/ws`;
}

function emit(msg) {
  for (const fn of listeners) {
    try {
      fn(msg);
    } catch {
      /* ignore listener errors */
    }
  }
}

export function connect() {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return socket;
  socket = new WebSocket(socketUrl());
  socket.onopen = () => emit({ type: '__open' });
  socket.onmessage = (e) => {
    let msg = null;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    emit(msg);
  };
  socket.onclose = () => {
    socket = null;
    emit({ type: '__close' });
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (listeners.size) connect();
    }, 2500);
  };
  socket.onerror = () => {};
  return socket;
}

export function subscribe(fn) {
  listeners.add(fn);
  connect();
  return () => listeners.delete(fn);
}