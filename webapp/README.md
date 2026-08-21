# DSA Practice Tracker

A hosted, cross-device practice tracker for the 367 curated DSA problems across 9 sets (Blind 75, NeetCode 150, Grind 75/169, Striver SDE, Top Interview 150, Pareto, Sean Prashad Patterns, Padho Patterns).

## What's inside

- **Next.js 14** (App Router) — one deployable app for UI + API.
- **Neon Postgres** — via `@neondatabase/serverless` (works from Vercel serverless).
- **Drizzle ORM** — schema-first, type-safe queries. Lazy-initialized so importing the DB module never fails a build.
- **Auth.js (NextAuth v5)** with the **Credentials provider** — email + password, bcrypt (cost 12) hashes stored in Postgres, JWT session cookies.
- **Zod** for request validation on the signup route.
- **Tailwind CSS** for styling; **Zustand** for client state.

Static catalog data (`src/data/catalog.json`, 367 problems) ships with the bundle for instant filtering; the database only holds **your account and progress + custom lists**.

## Feature checklist

### Auth
- Email + password signup and login (no OAuth provider needed).
- Passwords hashed with bcrypt before they hit the DB.
- JWT sessions — no `session` / `account` / `verificationToken` tables needed for the credentials flow.

### Filtering & views
- **Slide-in "Problem sets" panel** (☰ button) — pick one or many curated sets, plus your custom lists; combine with `ANY` (union) or `ALL` (intersection).
- **Column-header filter popovers** — Diff, Topic, Pattern, Status, In (number of curated sets a problem appears in), and Sets each open a checkbox popover directly from the table header. Only one open at a time; clicking outside closes it. Active headers glow signal-colored with a count badge.
- **"In" column** — how many curated sets each problem is part of, filterable by bucket (`1`…`6`, `7+`).
- **Loud count pill** in the top-right of the FilterBar — always shows how many problems match your current filters.
- Text search across title and slug.
- ★ Priority chip, Blind mode (hides Topic + Pattern), Shuffle, and sort by source order / difficulty / pattern / topic / title.

### Tracking
- Per-problem: status (`Todo` / `Attempted` / `Solved` / `Needs Review` / `Mastered`), Attempted + 3 revisions with **server-stamped dates**, confidence 1–5, ★ priority, notes.
- Optimistic UI writes, persisted via `/api/progress`.

### Custom lists
- Create lists ("Weekend", "Before onsite") from the Problem sets panel.
- **Two ways to fill them:**
  1. Activate a list, apply filters, hit **+ Add filtered** to bulk-add every matching problem (deduped).
  2. Click the **+ list** chip on any row for a per-row checkbox menu.
- Same menu removes a problem from a list.

### Dashboard
- Per-set progress bars and overall stats — cross-device via the DB.

## Deploy (one-time setup)

### 1. Neon database
1. Create a project at [neon.tech](https://neon.tech).
2. Copy the connection string from *Dashboard → Connection Details* — it looks like `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`.

### 2. Local
```bash
cp .env.example .env.local
# then fill in:
#   DATABASE_URL="<your Neon URL>"
#   AUTH_SECRET="<generate below>"
npx auth secret            # writes a real AUTH_SECRET into .env.local
npm install
npm run db:push            # creates the tables (users, progress, custom_list, custom_list_item)
npm run dev                # http://localhost:3000
```

Open `http://localhost:3000/signup`, create an account, and you're in.

### 3. Vercel
1. Push this repo to GitHub.
2. [vercel.com/new](https://vercel.com/new) → import the repo.
3. **Root Directory: `webapp`** — this app lives in a subfolder, not the repo root. Framework preset auto-detects as Next.js.
4. Add two env vars in *Project → Settings → Environment Variables* (all three environments: Production, Preview, Development):
   - `DATABASE_URL`
   - `AUTH_SECRET`

   Do **not** set `AUTH_URL` / `NEXTAUTH_URL` / `AUTH_TRUST_HOST` — Auth.js v5 auto-derives them from Vercel's env.
5. Deploy.

That's it — no OAuth apps to register, no callback URLs to update.

## Adding sets / features later

- **New problem set** — append to `src/data/catalog.json` (a new object under `lists` with `key`, `name`, `slugs` in source order). Every problem's `lists` array should include the new key. Rebuild — no schema change.
- **Company tags** — either add a `companies: string[]` field to each problem in `catalog.json` and a new column-header filter, or add a `companies` table if you want them per-user editable.
- **More filters** — the store (`src/lib/store.ts`) and selector (`src/lib/select.ts`) are the single place to add filter state and predicates. Column-header UI is one shared `HeaderFilter` in `src/components/ProblemTable.tsx`.
- **Spaced repetition** — revision dates are stored server-side; a "Due for review" queue is straightforward (surface problems whose last revision is > N days old).
- **Additional auth providers** (Google, GitHub, email link) — add another entry to `providers` in `src/auth.ts`. You'd also want to re-add the Drizzle adapter and `session` / `account` tables if you go OAuth.

## Notes

- **Lazy DB client.** `src/db/index.ts` proxies `db` and only constructs the Neon connection on first real query. This means importing an API route module never triggers a DB connection — so a missing env var at build time won't crash `next build`. It will only surface when the route actually runs.
- **Catalog is bundled JSON.** Filtering is instant and works offline once the page loads.
- **Progress writes are optimistic.** UI updates first, then `/api/progress` persists. Auth-gated, so nothing hits the DB before sign-in — anonymous users get a local-only sandbox.
- **Old auth tables** (`account`, `session`, `verificationToken`) still exist in the schema for a future OAuth add-back. Drizzle won't touch them; drop them in Neon manually if you want a clean DB.
- **Security.** Next was upgraded to `14.2.35` (2025-12-11 advisory patched). If `npm audit` flags `@auth/core` or `drizzle-orm`, those are pre-existing advisories tracked separately — none exploitable on this codebase's usage.
