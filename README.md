# Task API

A small CRUD API for managing a to-do list, built with Node.js and Express.
Data is stored in memory only (no database), so it resets whenever the server restarts.

## Install and run

```bash
npm install
npm start
```

The server runs at http://localhost:3000.
Interactive Swagger UI documentation is at http://localhost:3000/docs.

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
Date: Sun, 29 Nov 2026 18:11:45 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"Learn HTTP","done":true}
```

## Swagger UI

<img width="1912" height="962" alt="Screenshot 2026-11-30 000129" src="https://github.com/user-attachments/assets/3b653106-c35d-40e2-91e9-3ab7b304fd34" />



