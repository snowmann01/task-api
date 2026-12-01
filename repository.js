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

async function getAll() {
  const { rows } = await pool.query("SELECT * FROM tasks ORDER BY id");
  return rows;
}

async function getById(id) {
  const { rows } = await pool.query("SELECT * FROM tasks WHERE id = $1", [id]);
  return rows[0]; // undefined if no such task
}

async function create(title) {
  const { rows } = await pool.query(
    "INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING *",
    [title, false]
  );
  return rows[0];
}

async function update(id, title, done) {
  const { rows } = await pool.query(
    "UPDATE tasks SET title = $1, done = $2 WHERE id = $3 RETURNING *",
    [title, done, id]
  );
  return rows[0];
}

async function remove(id) {
  const result = await pool.query("DELETE FROM tasks WHERE id = $1", [id]);
  return result.rowCount > 0; // true if a row was deleted
}

module.exports = { pool, init, getAll, getById, create, update, remove };