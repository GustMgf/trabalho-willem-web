const db = require("./db");

async function ensureDatabaseSchema() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(180) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.query("ALTER TABLE monitors ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE");
  await db.query("ALTER TABLE alert_recipients ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE");
  await db.query("ALTER TABLE monitors ADD COLUMN IF NOT EXISTS ssl_expires_at DATE");
  await db.query("ALTER TABLE monitors ADD COLUMN IF NOT EXISTS domain_expires_at DATE");

  await db.query("CREATE INDEX IF NOT EXISTS idx_monitors_user_id ON monitors(user_id)");
  await db.query("CREATE INDEX IF NOT EXISTS idx_alert_recipients_user_id ON alert_recipients(user_id)");

  await db.query("ALTER TABLE monitors DROP CONSTRAINT IF EXISTS monitors_url_key");
  await db.query("ALTER TABLE alert_recipients DROP CONSTRAINT IF EXISTS alert_recipients_email_key");

  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_monitors_user_url_unique
    ON monitors(user_id, LOWER(url))
    WHERE user_id IS NOT NULL
  `);

  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_alert_recipients_user_email_unique
    ON alert_recipients(user_id, LOWER(email))
    WHERE user_id IS NOT NULL
  `);
}

module.exports = {
  ensureDatabaseSchema,
};
