CREATE TABLE IF NOT EXISTS chat_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count >= 0),
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS chat_limits_expiry ON chat_limits(expires_at);
