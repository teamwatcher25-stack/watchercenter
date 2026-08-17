import { useEffect, useState } from 'react';
import { fmtTime, timeAgo } from '../time.js';

const ICON = { crit: '■', warn: '▲', ok: '✓', info: '●' };

export default function AlertsFeed({ alerts }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const crit = alerts.filter((a) => a.level === 'crit').length;

  return (
    <>
      <div className="card-head">
        <span className="card-title">Watchtower Alerts <span className="en">// WEBHOOK PUSH</span></span>
        <span className="mini-status">
          {ICON[crit > 0 ? 'crit' : 'info']} {alerts.length} {crit > 0 ? `· ${crit} CRIT` : ''}
        </span>
      </div>
      <div className="card-body">
        {alerts.length === 0 ? (
          <div className="empty-hint">NO ALERTS · WATCHER STANDS BY</div>
        ) : (
          [...alerts].reverse().map((a) => (
            <div key={a.id || a.ts} className={`alert-item alert-${a.level || 'info'}`}>
              <div className="alert-rail" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="alert-title">
                  <span>{a.title || 'Alert'}</span>
                  <span className="alert-time">{timeAgo(a.ts, now)}</span>
                </div>
                {a.body ? <div className="alert-body">{a.body}</div> : null}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}