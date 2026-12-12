# Kanban Project

Single-board Kanban project-management MVP in `frontend/`.

## Database

`database/schema.sql` defines the PostgreSQL tables for boards, ordered columns,
and ordered cards. It also inserts the demo board and cards used by the frontend.
Apply it to a PostgreSQL database with:

```bash
psql "$DATABASE_URL" -f database/schema.sql
```

The frontend currently uses in-memory sample data; it is not connected to a database yet.

## Run

```bash
cd frontend
npm install
npm run dev
```
