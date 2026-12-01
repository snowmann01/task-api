require("dotenv").config();
const { Pool } = require("pg");

// A pool manages connections to Postgres. The URL comes from .env, never hardcoded.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create the table if missing, and seed 3 tasks only if it's empty
async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id    SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      done  BOOLEAN NOT NULL DEFAULT false
    )
  `);

  const { rows } = await pool.query("SELECT COUNT(*) AS count FROM tasks");

  if (Number(rows[0].count) === 0) {
    const examples = [
      ["Learn HTTP", true],
      ["Build a CRUD API", false],
      ["Publish to GitHub", false],
    ];
    for (const [title, done] of examples) {
      await pool.query("INSERT INTO tasks (title, done) VALUES ($1, $2)", [title, done]);
    }
  }
}

module.exports = { pool, init };