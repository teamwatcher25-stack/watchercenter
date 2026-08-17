-- Watcher Team Command Center - Database Schema
-- Run: psql -U postgres -d watcher -f init.sql

CREATE TABLE IF NOT EXISTS mood_trends (
  id BIGSERIAL PRIMARY KEY,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  mood_score NUMERIC(5,2) NOT NULL,
  volume NUMERIC(10,0) DEFAULT 0,
  source_category TEXT DEFAULT 'general'
);

CREATE TABLE IF NOT EXISTS daily_reports (
  id BIGSERIAL PRIMARY KEY,
  report_date DATE NOT NULL UNIQUE,
  sentiment NUMERIC(5,2) NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  alert_count INTEGER NOT NULL DEFAULT 0,
  tags TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS command_log (
  id BIGSERIAL PRIMARY KEY,
  direction TEXT NOT NULL DEFAULT 'out',
  message TEXT NOT NULL,
  reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alerts (
  id BIGSERIAL PRIMARY KEY,
  level TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL DEFAULT 'Alert',
  body TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forecast_snapshot (
  id BIGSERIAL PRIMARY KEY,
  day DATE NOT NULL,
  predicted NUMERIC(5,2) NOT NULL,
  confidence NUMERIC(4,3) NOT NULL DEFAULT 0.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (day)
);

-- Demo seed (optional)
INSERT INTO mood_trends (recorded_at, mood_score, volume, source_category)
SELECT NOW() - (g || ' hours')::interval,
       50 + 18 * sin(g::numeric / 6) + (random() * 8 - 4),
       1000 + (random() * 5000)::numeric,
       (ARRAY['x', 'meta', 'news', 'forums'])[1 + (g % 4)]
FROM generate_series(0, 23 * 30) AS g
ON CONFLICT DO NOTHING;