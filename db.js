const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS activities (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        distance_km NUMERIC(6,2) NOT NULL,
        duration_minutes INTEGER NOT NULL,
        date DATE NOT NULL,
        notes TEXT,
        is_public BOOLEAN DEFAULT FALSE,
        share_token VARCHAR(64),
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_activities_user_id ON activities(user_id)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_activities_share_token ON activities(share_token)
    `);

    console.log('Database migration completed.');
  } finally {
    client.release();
  }
}

function getPool() {
  return pool;
}

// Run migration if called directly
if (require.main === module) {
  require('dotenv').config();
  migrate().then(() => process.exit(0)).catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { getPool, migrate };

