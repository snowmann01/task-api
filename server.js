const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi.json");
const db = require("./db");
const repo = require("./repository");
const app = express();
const PORT = 3000;

app.use(express.json());

// Wraps async routes so errors reach the error handler instead of crashing Node
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Valid ids are whole numbers that fit in a Postgres integer; anything else is "not found"
const parseId = (value) =>
  /^\d+$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;

const toTask = (row) => ({ id: row.id, title: row.title, done: Boolean(row.done) });

const getTask = (id) => {
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(Number(id));
  return row ? toTask(row) : undefined;
};

app.get("/", (req, res) => {
  res.json({ name: "Task API", version: "1.0", endpoints: ["/tasks"] });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get(
  "/tasks",
  ah(async (req, res) => {
    res.json(await repo.getAll());
  })
);

app.get(
  "/tasks/:id",
  ah(async (req, res) => {
    const id = parseId(req.params.id);
    const task = id === null ? undefined : await repo.getById(id);
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json(task);
  })
);

app.post("/tasks", (req, res) => {
  const { title } = req.body || {};

  if (typeof title !== "string" || title.trim() === "") {
    return res
      .status(400)
      .json({ error: "title is required and must be a non-empty string" });
  }

  const info = db
    .prepare("INSERT INTO tasks (title, done) VALUES (?, 0)")
    .run(title.trim());
  res.status(201).json(getTask(info.lastInsertRowid));
});

app.put("/tasks/:id", (req, res) => {
  const task = getTask(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  const { title, done } = req.body || {};

  if (title === undefined && done === undefined) {
    return res
      .status(400)
      .json({ error: "Provide title and/or done in the request body" });
  }
  if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
    return res.status(400).json({ error: "title must be a non-empty string" });
  }
  if (done !== undefined && typeof done !== "boolean") {
    return res.status(400).json({ error: "done must be true or false" });
  }

  const newTitle = title !== undefined ? title.trim() : task.title;
  const newDone = done !== undefined ? done : task.done;

  db.prepare("UPDATE tasks SET title = ?, done = ? WHERE id = ?").run(
    newTitle,
    newDone ? 1 : 0,
    task.id
  );
  res.json(getTask(task.id));
});

app.delete("/tasks/:id", (req, res) => {
  const task = getTask(req.params.id);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }
  db.prepare("DELETE FROM tasks WHERE id = ?").run(task.id);
  res.status(204).send();
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  res.status(500).json({ error: "Internal server error" });
});

repo
  .init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Task API running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Could not connect to Postgres:", err.message);
    process.exit(1);
  });