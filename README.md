# Task API

A CRUD API for managing a to-do list, built with Node.js, Express and PostgreSQL.
The whole stack (API and database) runs in Docker with one command.

## Run everything with one command

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env     # on Windows cmd: copy .env.example .env
docker compose up
```

The API runs at http://localhost:3000 and Swagger UI is at http://localhost:3000/docs.
On first run the app creates the `tasks` table and seeds three example tasks.
Data is kept in a Docker volume (`taskdata`), so it survives `docker compose down` and `up`.

To stop: `docker compose down`. To wipe the data too: `docker compose down -v`.

## Environment variables

Copy `.env.example` to `.env` and edit if you like. The real `.env` is git-ignored.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Connection string used when running the API outside Docker |
| `POSTGRES_PASSWORD` | Database password, used by compose for both services |

Inside Docker, the API reaches the database at host `db` (the compose service name),
not `localhost`. Compose sets this for the `api` service automatically.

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

## Example request

```
curl -i http://localhost:3000/tasks/1
```

```
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 41
ETag: W/"29-I/MSs/i3I5NYYLwXrJBQG5e9eMw"
Date: Tue, 01 Dec 2026 22:28:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Learn HTTP","done":true}
```

## Data in the database

Output of `\dt` and `SELECT * FROM tasks;` inside the Postgres container:

![Postgres data](db-screenshot.png)

## Swagger UI

![Swagger UI](swagger.png)

