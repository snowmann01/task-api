require("dotenv").config();
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi.json");
const repo = require("./repository");
const supabase = require("./supabase");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Wraps async routes so errors reach the error handler instead of crashing Node
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Valid ids are whole numbers that fit in a Postgres integer; anything else is "not found"
const parseId = (value) =>
  /^\d+$/.test(value) && Number(value) <= 2147483647 ? Number(value) : null;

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

app.post(
  "/tasks",
  ah(async (req, res) => {
    const { title } = req.body || {};

    if (typeof title !== "string" || title.trim() === "") {
      return res
        .status(400)
        .json({ error: "title is required and must be a non-empty string" });
    }

    const task = await repo.create(title.trim());
    res.status(201).json(task);
  })
);

app.put(
  "/tasks/:id",
  ah(async (req, res) => {
    const id = parseId(req.params.id);
    const task = id === null ? undefined : await repo.getById(id);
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

    res.json(await repo.update(id, newTitle, newDone));
  })
);

app.delete(
  "/tasks/:id",
  ah(async (req, res) => {
    const id = parseId(req.params.id);
    const deleted = id === null ? false : await repo.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.status(204).send();
  })
);

// ---------- Auth: signup & login (Supabase does the real work) ----------
const isNonEmptyString = (v) => typeof v === "string" && v.trim() !== "";

app.post(
  "/auth/signup",
  ah(async (req, res) => {
    const { email, password } = req.body || {};

    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }
    res.status(201).json(data.user);
  })
);

app.post(
  "/auth/login",
  ah(async (req, res) => {
    const { email, password } = req.body || {};

    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      return res.status(401).json({ error: "Invalid login credentials" });
    }

    res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  })
);

// ---------- Public & protected routes ----------
app.get("/public/info", (req, res) => {
  res.json({ message: "Welcome stranger! This info is public." });
});

// Pulls the token out of "Authorization: Bearer <token>"; returns null if missing or malformed
const extractToken = (req) => {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
};

// ---------- Auth middleware: the one guard for every protected route ----------
const requireAuth = ah(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data || !data.user) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  req.user = data.user; // routes after this can use req.user
  req.token = token;
  next(); // let the request through to the route
});

app.get("/protected/profile", requireAuth, (req, res) => {
  const { id, email, created_at } = req.user;
  res.json({ id, email, created_at });
});

// Stage 4 checkpoint: a second protected route with ZERO new auth code
app.get("/protected/dashboard", requireAuth, (req, res) => {
  res.json({ message: `Welcome back, ${req.user.email}!` });
});

app.post(
  "/auth/logout",
  requireAuth,
  ah(async (req, res) => {
    // Revoke the session on Supabase's side using this user's token
    const response = await fetch(`${process.env.SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: process.env.SUPABASE_KEY,
        Authorization: `Bearer ${req.token}`,
      },
    });

    if (!response.ok) {
      return res.status(500).json({ error: "Logout failed" });
    }
    res.status(204).send();
  })
);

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
      console.log(`Server running at http://localhost:${PORT} and Supabase client ready`);
    });
  })
  .catch((err) => {
    console.error("Could not connect to Postgres:", err.message);
    process.exit(1);
  });