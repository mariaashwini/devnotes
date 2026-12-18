# DevNotes

A small blog: signed-in users write Markdown posts, comment on posts and tag them; anyone can read.
It is a learning project: a Nest.js + TypeORM + MariaDB API in `backend/` and a React + Vite + Ant Design app in `frontend/`.
Requirements and design live in [`docs/`](docs/).

## Requirements

- Node 26 (see `.nvmrc`)
- MariaDB 11: `docker compose up -d` starts one on `127.0.0.1:3306` with the `devnotes` and `devnotes_test` databases.
  Using a local MariaDB instead? Create both databases and a `devnotes` user with access to them, and set `DB_PORT` in `backend/.env`.
- The database must run in UTC, or the backend refuses to start. `docker-compose.yml` already starts MariaDB with `--default-time-zone=+00:00` or, for a native MariaDB install, add `default_time_zone='+00:00'` under `[mysqld]` in my.ini and restart MariaDB.

## Backend

```bash
cd backend
cp .env.example .env              # then set a random JWT_SECRET
cp .env.test.example .env.test    # e2e tests use devnotes_test
npm install
npm run migration:run
npm run start:dev                 # http://localhost:3000
```

## Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                       # http://localhost:5173
```

## Tests and checks

| Where | Command |
| --- | --- |
| backend | `npm run lint`, `npm test` (unit), `npm run test:e2e` (needs MariaDB; refuses to run unless `DB_NAME` ends in `_test`) |
| frontend | `npm run lint`, `npm test` (unit), `npm run build` |

CI (`.github/workflows/ci.yml`) runs the same commands on every pull request.
