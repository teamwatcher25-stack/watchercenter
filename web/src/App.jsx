import { useEffect, useState } from 'react';
import { api } from './api.js';
import { useSocketMsg } from './useSocketMsg.js';
import TopBar from './components/TopBar.jsx';
import DataViz from './components/DataViz.jsx';
import ForecastWidget from './components/ForecastWidget.jsx';
import CommandHub from './components/CommandHub.jsx';
import AlertsFeed from './components/AlertsFeed.jsx';

export default function App() {
  const [status, setStatus] = useState({ db: {}, webhook: {}, agent: 'Watcher Team', clients: 0 });
  const [alerts, setAlerts] = useState([]);
  const [wsOnline, setWsOnline] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const s = await api.status();
        if (alive) setStatus(s);
      } catch {
        /* backend not up yet */
      }
      try {
        const a = await api.alerts(40);
        if (alive) setAlerts(a);
      } catch {
        /* ignoring */
      }
    };
    load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const liveAlert = useSocketMsg((m) => m && m.type === 'alert');
  useEffect(() => {
    if (liveAlert && liveAlert.alert) setAlerts((prev) => [...prev, liveAlert.alert].slice(-80));
  }, [liveAlert]);

  const conn = useSocketMsg((m) => m && (m.type === '__open' || m.type === '__close'));
  useEffect(() => {
    if (conn) setWsOnline(conn.type === '__open');
  }, [conn]);

  return (
    <div className="app">
      <TopBar status={status} wsOnline={wsOnline} />
      <main className="shell">
        <section className="card col-viz"><DataViz /></section>
        <section className="card col-forecast"><ForecastWidget /></section>
        <section className="card col-hub"><CommandHub /></section>
        <section className="card col-alerts"><AlertsFeed alerts={alerts} /></section>
      </main>
    </div>
  );
}