const path = require('path');
const fs = require('fs');
require('dotenv').config();

const isPostgres = Boolean(
  process.env.DATABASE_URL &&
  (process.env.DATABASE_URL.startsWith('postgres://') || process.env.DATABASE_URL.startsWith('postgresql://'))
);

let knexConfig;

if (isPostgres) {
  knexConfig = {
    client: 'pg',
    connection: {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    },
    pool: { min: 2, max: 10 },
  };
} else {
  const dataDir = path.join(__dirname, '../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, 'menu.sqlite');
  knexConfig = {
    client: 'better-sqlite3',
    connection: {
      filename: dbPath
    },
    useNullAsDefault: true,
    pool: {
      afterCreate: (conn, done) => {
        // Enable WAL mode and 5s busy timeout for high-concurrency read/write throughput
        try {
          conn.pragma('journal_mode = WAL');
          conn.pragma('busy_timeout = 5000');
          conn.pragma('synchronous = NORMAL');
        } catch (err) {
          console.error('Failed to set SQLite pragma:', err);
        }
        done(null, conn);
      }
    }
  };
}

const knex = require('knex');
const db = knex(knexConfig);

module.exports = {
  db,
  isPostgres
};
