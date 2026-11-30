const Database = require("better-sqlite3");
const path = require("path");

// Opens tasks.db (creates the file automatically if it doesn't exist)
const db = new Database(path.join(__dirname, "tasks.db"));

// Create the table if it doesn't already exist.
// SQLite has no true boolean type, so "done" is stored as 0 (false) or 1 (true).
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    done  INTEGER NOT NULL DEFAULT 0
  )
`);

// Insert the three example tasks only if the table is empty
const { count } = db.prepare("SELECT COUNT(*) AS count FROM tasks").get();

if (count === 0) {
  const insert = db.prepare("INSERT INTO tasks (title, done) VALUES (?, ?)");
  insert.run("Learn HTTP", 1);
  insert.run("Build a CRUD API", 0);
  insert.run("Publish to GitHub", 0);
}

module.exports = db;