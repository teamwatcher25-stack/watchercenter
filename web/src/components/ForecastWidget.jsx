import { useEffect, useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { api } from '../api.js';
import { fmtDate } from '../time.js';

export default function ForecastWidget() {
  const [forecast, setForecast] = useState({ source: 'vector-store', points: [] });
  const [summary, setSummary] = useState({ trend: 'stable', direction: 0, next: null, horizon: 0 });
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [f, s] = await Promise.all([api.forecast(), api.forecastSummary()]);
        if (alive) {
          setForecast(f);
          setSummary(s);
          setErr(null);
        }
      } catch (e) {
        if (alive) setErr(e.message || 'DB_ERROR');
      }
    };
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const chartData = useMemo(
    () => forecast.points.map((p) => ({ day: p.day.slice(5), value: p.value, confidence: Math.round(p.confidence * 100) })),
    [forecast]
  );

  const delta = summary.direction ?? 0;
  const deltaCls = delta > 0.5 ? 'up' : delta < -0.5 ? 'down' : 'flat';
  const deltaTxt = `${delta > 0 ? '+' : ''}${Number(delta).toFixed(2)}`;

  return (
    <>
      <div className="card-head">
        <span className="card-title">Forecasting <span className="en">// VECTOR-STORE</span></span>
        <span className="mini-status"><span className="dot" /> INDEX ONLINE</span>
      </div>
      <div className="card-body">
        {err ? (
          <div className="err-hint">POSTGRES OFFLINE · {err}</div>
        ) : (
          <>
            <div className="forecast-trend">
              {summary.next != null ? (
                <>
                  <div className="big">{summary.next.toFixed(1)}</div>
                  <div className={`delta ${deltaCls}`}>{deltaTxt}</div>
                </>
              ) : (
                <div className="empty-hint">AWAITING FORECAST …</div>
              )}
            </div>
            <div className="forecast-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 6, bottom: 0, left: -24 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#55617a', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: '#55617a', fontSize: 9 }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip
                    contentStyle={{ background: '#0a0f18', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    labelFormatter={(v) => fmtDate(v ? `20${v}` : v)}
                    formatter={(value, name) => [value, name === 'value' ? 'predicted' : name]}
                  />
                  <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3, fill: '#8b5cf6', strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div style={{ height: 10 }} />
            <div className="kv">
              <span className="k">TREND</span>
              <span className="v">{String(summary.trend).toUpperCase()}</span>
            </div>
            <div className="kv">
              <span className="k">HORIZON</span>
              <span className="v">{forecast.points.length} DAYS</span>
            </div>
            <div className="kv">
              <span className="k">SOURCE</span>
              <span className="v">{String(forecast.source).toUpperCase()}</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}