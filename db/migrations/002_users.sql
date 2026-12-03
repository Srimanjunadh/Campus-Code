-- 002_users.sql
-- First slice of the move off the single app_state JSON document: users become a real,
-- queryable table. Additive only: app_state is left untouched, so a rollback is just
-- ignoring this table again.
--
-- The whole user record stays in data (jsonb) so nothing is lost, while the columns
-- beside it are the fields the application filters and joins on.

CREATE TABLE IF NOT EXISTS users (
  id            text PRIMARY KEY,
  tenant_id     text,
  department_id text,
  role          text,
  email         text,
  roll_number   text,
  full_name     text,
  password_hash text,
  active        boolean NOT NULL DEFAULT true,
  data          jsonb   NOT NULL,
  created_at    timestamptz,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS users_tenant_role_idx ON users (tenant_id, role);
CREATE INDEX IF NOT EXISTS users_department_idx  ON users (department_id);
CREATE INDEX IF NOT EXISTS users_email_idx       ON users (lower(email));
CREATE INDEX IF NOT EXISTS users_roll_idx        ON users (tenant_id, upper(roll_number));

-- Email is meant to be one account per address. This is created separately and is allowed
-- to fail on existing duplicates, so a historic duplicate cannot stop the server starting.
-- CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (lower(email)) WHERE email IS NOT NULL;
