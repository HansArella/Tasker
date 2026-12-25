-- Due Sheet backend schema (Cloudflare D1, database "duesheet")
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, name_lc TEXT NOT NULL UNIQUE,
  email TEXT, role TEXT NOT NULL DEFAULT 'student',
  pw_hash TEXT NOT NULL, pw_salt TEXT NOT NULL, pw_iter INTEGER NOT NULL,
  created_at INTEGER NOT NULL, last_active INTEGER);
CREATE TABLE IF NOT EXISTS state (user_id TEXT PRIMARY KEY, data TEXT NOT NULL DEFAULT '{}', updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);
-- config rows: pw_iter, admin_open ('1'/'0'), gate_salt, gate_hash (PBKDF2 of the admin code)
-- wrong tries on sign-in and the admin code, and new accounts. k holds only keyed hashes, n = tries, until = when the row stops counting
CREATE TABLE IF NOT EXISTS limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
-- accounts whose password was set by an admin: they have to choose their own at the next sign-in
CREATE TABLE IF NOT EXISTS temp_passwords (user_id TEXT PRIMARY KEY);
