-- Reference copy of the database schema.
-- The app creates these tables automatically on first use (see src/lib/db.ts),
-- so you do not have to run this file. It is here so you can read or migrate the structure.

CREATE TABLE IF NOT EXISTS courses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  kind        TEXT    NOT NULL,            -- general | exam | intensive | kids | business | private
  level       TEXT    NOT NULL,            -- A1, A2, B1, B2, C1, C2 or free text like "A1-B1"
  schedule    TEXT    NOT NULL DEFAULT '', -- e.g. "Mon & Wed 18:00-19:30"
  start_date  TEXT    NOT NULL DEFAULT '', -- free text or a date, shown as-is
  price       TEXT    NOT NULL DEFAULT '', -- free text, e.g. "3.500 MKD / month"
  seats       INTEGER,                     -- NULL = unlimited
  is_open     INTEGER NOT NULL DEFAULT 1,  -- 1 = accepts registrations
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  course_id    INTEGER,
  course_label TEXT    NOT NULL DEFAULT '',
  full_name    TEXT    NOT NULL,
  email        TEXT    NOT NULL,
  phone        TEXT    NOT NULL,
  message      TEXT    NOT NULL DEFAULT '',
  status       TEXT    NOT NULL DEFAULT 'new', -- new | contacted | enrolled | cancelled
  notes        TEXT    NOT NULL DEFAULT '',
  locale       TEXT    NOT NULL DEFAULT 'en'
);

CREATE INDEX IF NOT EXISTS idx_reg_status  ON registrations(status);
CREATE INDEX IF NOT EXISTS idx_reg_course  ON registrations(course_id);
CREATE INDEX IF NOT EXISTS idx_reg_created ON registrations(created_at);

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
