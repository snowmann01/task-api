# Task API

A CRUD API for managing a to-do list, built with Node.js, Express and SQLite.
Tasks are stored in a SQLite database, so they survive server restarts.

## Install and run

```bash
npm install
npm start
```

The server runs at http://localhost:3000.
Swagger UI documentation is at http://localhost:3000/docs.

On first run the app automatically creates the database file, creates the `tasks`
table, and inserts three example tasks. After that, the examples are not inserted again.

## Why SQLite?

SQLite is a full SQL database that lives in a single file, with no separate
database server to install or run. That makes it ideal for learning and for small
projects: anyone who clones this repo can run it with just `npm install`.
The API layer stays the same if the storage later moves to a bigger database
such as PostgreSQL.

## Where is the database?

The database is the file `tasks.db`, created automatically in the project root
(next to `server.js`). It is listed in `.gitignore`, so it is not committed.
Deleting the file resets the data, and a new one is created on the next start.

## Database structure

| Column | Type | Notes |
|---|---|---|
| id | INTEGER | Primary key, assigned automatically |
| title | TEXT | Required |
| done | INTEGER | 0 = not done, 1 = done (the API returns true/false) |

## Endpoints

| Method | Path | Description | Success | Errors |
|---|---|---|---|---|
| GET | `/` | API info | 200 | |
| GET | `/health` | Health check | 200 | |
| GET | `/tasks` | List all tasks | 200 | |
| GET | `/tasks/:id` | Get one task | 200 | 404 |
| POST | `/tasks` | Create a task (`{"title": "..."}`) | 201 | 400 |
| PUT | `/tasks/:id` | Update title and/or done | 200 | 400, 404 |
| DELETE | `/tasks/:id` | Delete a task | 204 | 404 |

## Database viewer

I explored the database with DB Browser for SQLite:

![DB Browser screenshot](db-viewer.png)

Example SQL query I ran:

```sql
SELECT * FROM tasks WHERE done = 1;
```

## Swagger UI

<img width="1912" height="962" alt="Screenshot 2026-11-30 000129" src="https://github.com/user-attachments/assets/3b653106-c35d-40e2-91e9-3ab7b304fd34" />

