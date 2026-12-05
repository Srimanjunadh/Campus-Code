-- Additive only. Holds SmartCompile's in-memory store as one JSON document until features move to relational tables.
-- The server also creates this table on start (lib/state-store.mjs).
CREATE TABLE IF NOT EXISTS app_state (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
