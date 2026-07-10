CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS monitors (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  url VARCHAR(500) NOT NULL,
  interval_minutes INTEGER NOT NULL DEFAULT 5 CHECK (interval_minutes >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ssl_expires_at DATE,
  domain_expires_at DATE,
  current_status VARCHAR(20) NOT NULL DEFAULT 'unknown',
  last_status_code INTEGER,
  last_response_time_ms INTEGER,
  last_checked_at TIMESTAMP,
  last_error TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alert_recipients (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS monitor_recipients (
  monitor_id INTEGER NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  recipient_id INTEGER NOT NULL REFERENCES alert_recipients(id) ON DELETE CASCADE,
  PRIMARY KEY (monitor_id, recipient_id)
);

CREATE TABLE IF NOT EXISTS monitor_events (
  id SERIAL PRIMARY KEY,
  monitor_id INTEGER NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL,
  status_code INTEGER,
  response_time_ms INTEGER,
  error_message TEXT,
  checked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_alerts (
  id SERIAL PRIMARY KEY,
  monitor_id INTEGER NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES monitor_events(id) ON DELETE SET NULL,
  recipient_email VARCHAR(180) NOT NULL,
  alert_type VARCHAR(30) NOT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  delivery_status VARCHAR(30) NOT NULL DEFAULT 'sent'
);

CREATE INDEX IF NOT EXISTS idx_monitor_events_monitor_id
ON monitor_events(monitor_id);

CREATE INDEX IF NOT EXISTS idx_monitor_events_checked_at
ON monitor_events(checked_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_alerts_monitor_id
ON email_alerts(monitor_id);

CREATE INDEX IF NOT EXISTS idx_monitors_user_id
ON monitors(user_id);

CREATE INDEX IF NOT EXISTS idx_alert_recipients_user_id
ON alert_recipients(user_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_monitors_user_url_unique
ON monitors(user_id, LOWER(url))
WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_alert_recipients_user_email_unique
ON alert_recipients(user_id, LOWER(email))
WHERE user_id IS NOT NULL;
