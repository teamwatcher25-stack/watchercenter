import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useSocketMsg } from '../useSocketMsg.js';
import { fmtTime, timeAgo } from '../time.js';

let seq = 0;
const key = () => `m${Date.now()}_${seq++}`;

export default function CommandHub() {
  const [thread, setThread] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    let alive = true;
    api.log(100)
      .then((rows) => {
        if (!alive) return;
        const items = [];
        for (const r of rows) {
          items.push({ key: key(), refId: null, who: 'user', text: r.message, reply: null, ts: r.ts, status: 'ok' });
          if (r.reply) items.push({ key: key(), who: 'agent', text: r.reply, ts: r.ts, status: 'ok' });
        }
        setThread(items);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const patchByRef = (refId, patch) => {
    setThread((prev) => {
      let idx = prev.findIndex((m) => m.who === 'user' && m.refId === refId);
      if (idx === -1) idx = prev.map((m) => m.who === 'user' ? m.refId : null).lastIndexOf(refId);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch };
      return next;
    });
  };

  const liveReply = useSocketMsg((m) => m && m.type === 'chat-reply');
  useEffect(() => {
    if (!liveReply) return;
    patchByRef(liveReply.refId, { reply: liveReply.reply, status: 'ok' });
    if (!liveReply.refId || !thread.some((m) => m.who === 'user' && m.refId === liveReply.refId)) {
      setThread((prev) => [
        ...prev,
        { key: key(), who: 'agent', text: liveReply.reply, ts: liveReply.ts, status: 'ok' }
      ]);
    }
  }, [liveReply]);

  const liveFailed = useSocketMsg((m) => m && m.type === 'chat-failed');
  useEffect(() => {
    if (!liveFailed) return;
    patchByRef(liveFailed.refId, { status: 'failed' });
  }, [liveFailed]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread.length, thread[thread.length - 1]?.reply]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setSending(true);
    const entry = { key: key(), refId: null, who: 'user', text, reply: null, ts: new Date().toISOString(), status: 'pending' };
    setThread((prev) => [...prev, entry]);
    try {
      const res = await api.chat(text);
      if (res.ok && res.reply) {
        patchByRef(res.refId, { reply: res.reply, status: 'ok' });
      } else if (res.ok && res.refId) {
        patchByRef(res.refId, { refId: res.refId });
      } else {
        patchByRef(res.refId, { status: 'failed' });
      }
    } catch (e) {
      patchByRef(null, {});
      setThread((prev) => prev.map((m) => (m.key === entry.key ? { ...m, status: 'failed' } : m)));
    } finally {
      setSending(false);
    }
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <>
      <div className="card-head">
        <span className="card-title">Command Hub <span className="en">// DIRECT WEBHOOK LINK</span></span>
        <span className="mini-status"><span className="dot" /> LIVE CHANNEL</span>
      </div>
      <div className="card-body hub-thread" ref={scrollRef}>
        {thread.length === 0 ? (
          <div className="empty-hint">ARCHIVE EMPTY · SEND YOUR FIRST COMMAND</div>
        ) : (
          thread.map((m) => (
            <div key={m.key} className={`msg ${m.who} ${m.status === 'pending' ? 'pending' : ''} ${m.status === 'failed' ? 'failed' : ''}`}>
              <span className="who">{m.who === 'user' ? 'OPERATOR' : 'WATCHER TEAM'}</span>
              <div className="bubble">{m.text}</div>
              {m.who === 'user' && m.reply && (
                <>
                  <span className="who" style={{ color: 'var(--accent-2)', marginTop: 6 }}>WATCHER TEAM</span>
                  <div className="bubble" style={{ background: 'rgba(255,255,255,0.04)' }}>{m.reply}</div>
                </>
              )}
              <span className="when">{timeAgo(m.ts)} · {fmtTime(m.ts)}</span>
            </div>
          ))
        )}
        {sending && <div className="msg agent pending"><span className="who">WATCHER TEAM</span><div className="bubble">processing…</div></div>}
      </div>
      <div className="hub-input">
        <textarea
          rows={2}
          placeholder="اكتب أمرك هنا أو أرسل Webhook Payload …"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
        />
        <button className="hub-send" onClick={send} disabled={sending || !input.trim()}>{sending ? 'SENDING' : 'TRANSMIT'}</button>
      </div>
    </>
  );
}