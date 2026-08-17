import { WebSocketServer } from 'ws';
import { config } from './config.js';

let wss = null;

export function attachWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (socket) => {
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });
    socket.send(JSON.stringify({ type: 'ready', agent: config.agentName }));
  });

  const interval = setInterval(() => {
    for (const client of wss.clients) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30000);
  wss.on('close', () => clearInterval(interval));

  return wss;
}

export function broadcast(payload) {
  if (!wss) return 0;
  const data = JSON.stringify(payload);
  let sent = 0;
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN) {
      client.send(data);
      sent++;
    }
  }
  return sent;
}

export function getClients() {
  return wss ? wss.clients.size : 0;
}