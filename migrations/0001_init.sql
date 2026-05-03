CREATE TABLE IF NOT EXISTS intel_items (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  published_at TEXT,
  discovered_at TEXT NOT NULL,
  summary_raw TEXT,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  tags_json TEXT NOT NULL DEFAULT '[]',
  raw_ref TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_intel_items_discovered_at
ON intel_items(discovered_at);

CREATE INDEX IF NOT EXISTS idx_intel_items_source
ON intel_items(source);
