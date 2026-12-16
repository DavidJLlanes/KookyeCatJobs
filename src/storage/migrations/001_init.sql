CREATE TABLE jobs (
  id              TEXT PRIMARY KEY,
  city_slug       TEXT NOT NULL,
  source_id       TEXT NOT NULL,
  external_id     TEXT,
  title           TEXT NOT NULL,
  company         TEXT NOT NULL,
  municipality    TEXT NOT NULL,
  ring            INTEGER NOT NULL,
  location_text   TEXT,
  url             TEXT NOT NULL,
  posted_at       TEXT,
  employment_type TEXT,
  salary_text     TEXT,
  excerpt         TEXT,
  fingerprint     TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'active',
  first_seen_at   TEXT NOT NULL,
  last_seen_at    TEXT NOT NULL,
  missed_runs     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_jobs_city_status ON jobs (city_slug, status);
CREATE INDEX idx_jobs_source_status ON jobs (source_id, status);
CREATE INDEX idx_jobs_fingerprint ON jobs (fingerprint);

CREATE TABLE runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id   TEXT NOT NULL,
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  status      TEXT NOT NULL,
  found       INTEGER NOT NULL DEFAULT 0,
  inserted    INTEGER NOT NULL DEFAULT 0,
  updated     INTEGER NOT NULL DEFAULT 0,
  expired     INTEGER NOT NULL DEFAULT 0,
  skipped     INTEGER NOT NULL DEFAULT 0,
  error       TEXT
);

CREATE INDEX idx_runs_source ON runs (source_id, id);
