# Kanban Board

Next.js Kanban board with Supabase Auth and per-user board storage.

## Connect Supabase

1. The local `frontend/.env.local` already contains this project's Supabase URL and publishable key. This file is ignored by Git. For another environment, copy `.env.example` to `.env.local` and fill in the project's URL and publishable key.
2. In the Supabase Dashboard, open **SQL Editor**, paste and run [`../database/schema.sql`](../database/schema.sql). It creates the tables, read-only Row Level Security policies, and the ownership-checking save function. It also works with the earlier Kanban tables; old rows without an owner stay hidden.
3. In **Authentication → URL Configuration**, set the Site URL to your app URL (for local development, `http://localhost:3000`). Add deployed and preview URLs to the allowed redirect URLs.
4. In **Authentication → Providers → Email**, leave email/password enabled and turn on email confirmations. New accounts receive the sample board after confirming their email and signing in.
5. Start the frontend with `npm run dev`.

The browser uses only the publishable key. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_` variable.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm test
npm run test:e2e
```
