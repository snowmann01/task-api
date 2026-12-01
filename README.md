# Task API with Auth

A Node.js + Express API with user authentication handled by **Supabase Auth**.
Users can sign up, log in and log out; protected routes verify the JWT with Supabase
through one reusable middleware. The original task CRUD runs on PostgreSQL in Docker.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Authentication, Sign In / Providers, Email**, turn **Confirm email** off (practice project only).
3. Copy your **Project URL** and **anon (public) key** from **Project Settings, API**.
   Never use the `service_role` key.
4. Create your env file and fill in the values:

```bash
cp .env.example .env     # on Windows cmd: copy .env.example .env
```

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_KEY` | Your Supabase anon key |
| `PORT` | Server port (default 3000) |
| `DATABASE_URL` | Postgres connection string (used when running outside Docker) |
| `POSTGRES_PASSWORD` | Database password used by docker compose |

`.env` is git-ignored and must never be committed.

## Run it

```bash
docker compose up --build
```

The API runs at http://localhost:3000 and Swagger UI at http://localhost:3000/docs.

To run without Docker for the API (database still in Docker):

```bash
docker compose up -d db
npm install
npm start
```

## API reference

### Auth and protected routes

| Method | Path | Purpose | Auth needed | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/signup` | Create an account | No | 201 | 400 |
| POST | `/auth/login` | Log in, returns JWT | No | 200 | 400, 401 |
| POST | `/auth/logout` | End the session | Bearer token | 204 | 401 |
| GET | `/protected/profile` | Private profile data | Bearer token | 200 | 401 |
| GET | `/protected/dashboard` | Second protected route | Bearer token | 200 | 401 |
| GET | `/public/info` | Public data | No | 200 | |

Send tokens as `Authorization: Bearer <access_token>`.

### Task routes (from earlier assignments, open)

| Method | Path | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/tasks` | List tasks | 200 | |
| GET | `/tasks/:id` | Get one task | 200 | 404 |
| POST | `/tasks` | Create a task | 201 | 400 |
| PUT | `/tasks/:id` | Update a task | 200 | 400, 404 |
| DELETE | `/tasks/:id` | Delete a task | 204 | 404 |

## How the auth works

1. The client sends credentials to `/auth/login`; the server forwards them to Supabase.
2. Supabase returns a JWT access token, which the client keeps.
3. On protected routes the `requireAuth` middleware extracts the bearer token and calls
   `supabase.auth.getUser(token)`. Bad or expired tokens get `401`; valid ones attach
   the user to `req.user` and the route runs.

The server never stores or hashes passwords; Supabase does.

```

## Swagger UI

Click **Authorize**, paste an access token from `/auth/login`, then try the protected routes.

![Swagger UI with bearer auth](swagger-auth.png)