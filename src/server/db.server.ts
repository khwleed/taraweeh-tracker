import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const DB_PATH = resolve(process.env.DATABASE_PATH ?? 'data/taraweeh.db')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS masjids (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  taraweeh_time TEXT NOT NULL DEFAULT '',
  rakaat INTEGER NOT NULL DEFAULT 20,
  witr INTEGER NOT NULL DEFAULT 3,
  ramadan_year INTEGER NOT NULL,
  first_night_date TEXT NOT NULL,          -- ISO date of the evening of the first Taraweeh
  preset TEXT NOT NULL,
  snap TEXT NOT NULL,
  start_ayah INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS masjid_members (
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'imam')),
  PRIMARY KEY (masjid_id, user_id)
);
CREATE TABLE IF NOT EXISTS nights (
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  n INTEGER NOT NULL,
  planned_end INTEGER,
  actual_end INTEGER,
  cancelled INTEGER NOT NULL DEFAULT 0,
  rakaat INTEGER,                          -- override for this night
  imam_name TEXT,
  note TEXT,
  note_author TEXT,
  note_updated_at TEXT,
  PRIMARY KEY (masjid_id, n)
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY,
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS changes (
  id INTEGER PRIMARY KEY,
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  summary TEXT NOT NULL,
  public INTEGER NOT NULL DEFAULT 0,       -- shown to followers as a schedule update
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS follows (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, masjid_id)
);
CREATE TABLE IF NOT EXISTS attendance (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  masjid_id INTEGER NOT NULL REFERENCES masjids(id) ON DELETE CASCADE,
  n INTEGER NOT NULL,
  PRIMARY KEY (user_id, masjid_id, n)
);
`

let instance: Database.Database | undefined

export function db(): Database.Database {
  if (!instance) {
    mkdirSync(dirname(DB_PATH), { recursive: true })
    instance = new Database(DB_PATH)
    instance.pragma('journal_mode = WAL')
    instance.pragma('foreign_keys = ON')
    instance.exec(SCHEMA)
  }
  return instance
}
