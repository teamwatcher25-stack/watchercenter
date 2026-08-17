import { useEffect, useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { api } from '../api.js';
import { fmtDate, fmtTime } from '../time.js';

function aggregateDaily(mood) {
  const map = new Map();
  for (const p of mood) {
    const d = p.ts.slice(0, 10);
    const acc = map.get(d) || { day: d, mood: 0, n: 0, volume: 0 };
    acc.mood += p.mood;
    acc.volume += p.volume || 0;
    acc.n += 1;
    map.set(d, acc);
  }
  return [...map.values()]
    .map((a) => ({ day: a.day, mood: Math.round((a.mood / a.n) * 100) / 100, volume: Math.round(a.volume) }))
    .sort((a, b) => (a.day < b.day ? -1 : 1));
}

export default function DataViz() {
  const [mood, setMood] = useState([]);
  const [reports, setReports] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [m, r] = await Promise.all([api.mood(30), api.reports(15)]);
        if (alive) {
          setMood(m);
          setReports(r);
          setErr(null);
        }
      } catch (e) {
        if (alive) setErr(e.message || 'DB_ERROR');
      }
    };
    load();
    const t = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const { daily, current, delta, volume, loadErr } = useMemo(() => {
    const daily = aggregateDaily(mood);
    let current = null;
    let delta = 0;
    let volume = 0;
    if (daily.length >= 2) {
      current = daily[daily.length - 1].mood;
      delta = Math.round((current - daily[daily.length - 2].mood) * 100) / 100;
      for (let i = Math.max(0, daily.length - 7); i < daily.length; i++) volume += daily[i].volume || 0;
    } else if (daily.length === 1) {
      current = daily[0].mood;
    }
    return { daily, current, delta, volume, loadErr: err };
  }, [mood, err]);

  const deltaCls = delta > 0.5 ? 'ok' : delta < -0.5 ? 'danger' : 'warn';

  return (
    <>
      <div className="card-head">
        <span className="card-title">Data Visualization <span className="en">// LIVE TELEMETRY</span></span>
        <span className="mini-status"><span className="dot" /> STREAM</span>
      </div>
      <div className="card-body">
        <div className="frame">
          <div className="frame-label">Public Mood Analysis · المزاج العام</div>
          {current == null && !loadErr ? (
            <div className="empty-hint">AWAITING DATA FROM POSTGRES …</div>
          ) : (
            <div className="stat-row">
              <div className="stat">
                <span className="l">Current Mood</span>
                <span className="v">{current == null ? '—' : current.toFixed(1)}</span>
              </div>
              <div className="stat">
                <span className="l">24h Delta</span>
                <span className={`v ${deltaCls}`}>{delta > 0 ? '+' : ''}{delta.toFixed(1)}</span>
              </div>
              <div className="stat">
                <span className="l">Volume · 7d</span>
                <span className="v">{volume.toLocaleString()}</span>
              </div>
            </div>
          )}
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 6, right: 6, bottom: 0, left: -18 }}>
                <defs>
                  <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4fb" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2dd4fb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#55617a', fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }}
                  tickFormatter={(v) => v.slice(5)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#55617a', fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{ background: '#0a0f18', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  labelFormatter={(v) => fmtDate(v)}
                />
                <ReferenceLine y={50} stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="mood" stroke="#2dd4fb" strokeWidth={1.8} fill="url(#moodGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={{ height: 12 }} />

        <div className="frame">
          <div className="frame-label">Daily Reports · التقارير اليومية</div>
          {loadErr ? (
            <div className="err-hint">POSTGRES OFFLINE · {loadErr}</div>
          ) : reports.length === 0 ? (
            <div className="empty-hint">NO REPORTS IN STORAGE</div>
          ) : (
            reports.map((r) => (
              <div key={r.d} className="report-item">
                <div className="report-top">
                  <span className="report-date">{r.d}</span>
                  <span className="tag">score {Number(r.sentiment).toFixed(2)}</span>
                </div>
                <div className="report-summary">{r.summary || '—'}</div>
                <div className="report-meta">
                  <span>ALERTS {r.alerts}</span>
                  {r.tags && r.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}