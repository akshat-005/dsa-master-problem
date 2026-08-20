# DSA Practice Tracker

A hosted, cross-device practice tracker for the 367 curated DSA problems across 9 sets (Blind 75, NeetCode 150, Grind 75/169, Striver SDE, Top Interview 150, Pareto, Sean Prashad Patterns, Padho Patterns).

## What's inside

- **Next.js 14** (App Router) — one deployable app for UI + API.
- **Neon Postgres** — via `@neondatabase/serverless` (works from Vercel edge/serverless).
- **Drizzle ORM** — schema-first, type-safe queries.
- **Auth.js (NextAuth v5)** with the Drizzle adapter and GitHub sign-in.
- **Tailwind CSS** for styling; **Zustand** for client state.

Static catalog data (`src/data/catalog.json`, 367 problems) ships with the bundle for instant filtering; the database only holds **your progress + custom lists**.

## Feature checklist

- Filter by set, difficulty, pattern, topic, status, priority, plus text search.
- Toggle multiple sets and combine with `ANY` (union) or `ALL` (intersection).
- Custom lists — create your own (“Weekend”, “Before onsite”), add filtered problems in bulk, delete anytime.
- Per-problem tracking: status, Attempted + up to 3 revisions with **server-stamped dates**, confidence 1–5, ★ priority, notes.
- **Blind mode** hides Data Structure and Pattern columns.
- **Shuffle** for randomized practice; sort back by source order / difficulty / pattern / topic / title.
- **Dashboard** with per-set progress bars and overall stats.
- Cross-device sync via database — the same account on phone or laptop sees the same progress.

## Deploy (one-time setup)

### 1. Neon database
1. Create a project at [neon.tech](https://neon.tech).
2. Copy the connection string from *Dashboard → Connection Details* — it looks like `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`.

### 2. GitHub OAuth
1. Go to [github.com/settings/developers](https://github.com/settings/developers) → **New OAuth App**.
2. Homepage URL: your Vercel URL (e.g. `https://dsa-practice.vercel.app`). Authorization callback URL: `https://dsa-practice.vercel.app/api/auth/callback/github`.
3. Save the Client ID and generate a Client Secret.

### 3. Local
```bash
cp .env.example .env.local
# fill in DATABASE_URL, AUTH_SECRET (run `npx auth secret`), AUTH_GITHUB_ID, AUTH_GITHUB_SECRET
npm install
npm run db:push        # creates the tables in Neon
npm run dev            # http://localhost:3000
```

### 4. Vercel
1. Push this folder to a GitHub repo.
2. [vercel.com/new](https://vercel.com/new) → import the repo → **Framework = Next.js** (auto-detected).
3. Add the four env vars from `.env.example` in *Project → Settings → Environment Variables*.
4. Deploy. Update your GitHub OAuth callback URL to the production domain if you used a placeholder.

That's it — sign in with GitHub, start ticking.

## Adding sets / features later

- **New problem set** — append to `src/data/catalog.json` (a new object under `lists` with `key`, `name`, `slugs` in source order). Every problem's `lists` array should include the new key. Rebuild — no schema change.
- **Company tags** — either add a `companies: string[]` field to each problem in `catalog.json` and a new filter, or add a `companies` table if you want them per-user editable. The 471-company data from the earlier build is ready to fold in.
- **More filters** — the store (`src/lib/store.ts`) and selector (`src/lib/select.ts`) are the single place to add filter state and predicates.
- **Spaced repetition** — dates are stored server-side; a "Due for review" queue is straightforward (e.g. surface problems whose last revision is > N days old).

## Notes

- The catalog is bundled as JSON, so filtering is instant and works offline once loaded.
- Progress writes are optimistic in the UI and persisted via `/api/progress`. Auth-gated, so nothing hits the DB before sign-in.
- If you ever swap providers (Google, email, etc.), just add another entry to `providers` in `src/auth.ts`.
