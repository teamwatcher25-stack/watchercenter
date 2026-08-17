import { useEffect, useState } from 'react';
import { fmtClock } from '../time.js';

function stateOf(db, webhook) {
  if (!db) return { cls: 'off', label: 'STORAGE' };
  if (!webhook.configured) return { cls: 'pending', label: 'WEBHOOK' };
  if (webhook.lastOk && Date.now() - new Date(webhook.lastOk).getTime() < 120000) return { cls: 'on', label: 'LINK' };
  return { cls: 'pending', label: 'LINK' };
}

export default function TopBar({ status, wsOnline }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dbOk = Boolean(status.db && status.db.connected);
  const dbLat = status.db && status.db.latencyMs;

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">W//T</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div className="brand-title">WATCHER TEAM <span className="accent">//</span> COMMAND CENTER</div>
          <div className="brand-sub">STRATEGIC INTEL DASHBOARD · الحملة · الذاكرة الطويلة</div>
        </div>
      </div>

      <div className="topmeta">
        <div className="clock mono">{fmtClock(now)}</div>

        <span className={`status-pill ${wsOnline ? 'on' : 'off'}`}>
          <span className="dot" /> LINK
        </span>

        <span className={`status-pill ${dbOk ? 'on' : 'off'}`}>
          <span className="dot" /> STORAGE{dbOk && dbLat != null ? ` · ${dbLat}ms` : ''}
        </span>

        <span className={`status-pill ${stateOf(dbOk, status.webhook || {}).cls}`}>
          <span className="dot" /> {stateOf(dbOk, status.webhook || {}).label}
        </span>
      </div>
    </header>
  );
}