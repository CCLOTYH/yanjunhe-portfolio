# Viber Development Log — Final Project (P0.1–P0.6)

All work was developed interactively with the Viber coding agent on branch
`final/main` (midterm preserved on `midterm` and tagged `midterm-final`;
pre-migration state tagged `pre-migration`). JSON snapshots of all stores were
taken before any database work (`backups/json-snapshot-20261212/`, gitignored).

## Phase P0.1 — Baseline (commit `b6adba8` on `final/main`)
- Audited the midterm codebase first (structure, stores, tests, contracts).
- Inspected the one uncommitted change (`data/projects.json` `updatedAt`
  timestamp) and reverted it deliberately instead of committing.
- Tagged `midterm-final`, created `final/main`, tagged `pre-migration`.
- Backed up all four JSON stores, including the gitignored private
  `contacts.json`.

## Phase P0.2 — Infrastructure (commits `d611544`, `22b35c3`)
- Started with Prisma **8 RC** per the default `npm install prisma`; discovered
  the v8 CLI had restructured (`prisma orm init`, contract-based workflow) and
  **decided to downgrade to stable Prisma 7** for the deliverable, per
  instruction. Removed all `@prisma/orm-*` v8 packages.
- Learned Prisma 7 breaking change the hard way: `url` is no longer allowed in
  the schema `datasource` block — connection moved to `prisma.config.ts`
  (`datasource: { url }`), verified with `prisma validate`.
- Docker was missing on the machine at first; after Docker Desktop was
  installed, the agent shell needed `~/.docker/bin` prepended to PATH (session
  predated the install). Compose verified: `postgres:18-alpine`, named volume,
  healthcheck.
- `prisma migrate dev` on an empty schema applied only the
  `_prisma_migrations` baseline (no SQL migration exists with zero models —
  documented as expected behavior).
- Wrote `scripts/db-smoke.ts` (raw create/read/drop through the Prisma client)
  and verified real read/write against PostgreSQL 18.7.

## Phase P0.3 — Schema, migration, seed (commit `6b3679c`)
- Designed `Experience`, `Project`, `Skill`, `Evidence` + `ProjectSkill` join;
  applied migration `20261213234853_init`.
- **Debug:** after the first model migration the client was not regenerated
  (empty `src/generated/prisma/models/`) — explicit `npx prisma generate`
  resolved it.
- **Debug:** seed failed with `DATABASE_URL is not set` — `prisma db seed`
  does not inject `.env` into the spawned process; fixed by importing
  `dotenv/config` in the seed script.
- Seed uses public portfolio data only (projects JSON + public about-me bio),
  preserves slugs/numbers/content exactly, and creates internal evidence links
  only (no invented external URLs).
- Verified relational queries (`scripts/db-relcheck.ts`): project→skills,
  project→evidence, project→experience (linked and NULL), skill→evidence.

## Phase P0.4 — CRUD APIs, admin, explorer (commit `b6d8e1b`)
- Built `lib/portfolio/*` (validation, auth, db, api) and four route files;
  kept the existing JSON APIs untouched.
- **Debug:** the test `url()` helper dropped the `?` separator, so query
  params silently vanished — a batch of "failures" disappeared once fixed.
- **Debug:** Prisma scalar-list `has` is case-sensitive; search over
  `focusAreas` was rewritten to match stored values case-insensitively.
- **Debug:** composite-PK join rows have no `id` — client keys and types were
  corrected to use the skill id.
- **Debug:** generated `.d.ts`/TS types surfaced lint errors — generated
  output excluded from ESLint; `ProjectPatch.number` narrowed (DB column is
  NOT NULL); update input typed via `satisfies Prisma.ProjectUncheckedUpdateInput`.
- Admin write protection: `ADMIN_API_TOKEN` + timing-safe compare; 401/503
  semantics; token kept in `sessionStorage` (cleared automatically on 401).
- 10 integration tests against a disposable `portfolio_test` database
  (created + migrated by the test itself, truncated per test).

## Phase P0.5 — PostgreSQL authoritative for projects (commit `c85cff6`)
- Rewrote `lib/project-store.ts` internals to Prisma **while preserving the
  public contract** (exports, JSON-shaped `Project` with nested `details`,
  numeric sort, deep merge, ISO timestamps). Homepage, `/projects`,
  `/projects/[slug]`, and `/api/projects` all became DB-backed with no client
  changes.
- **Debug:** `deleteProject` returned 500 for unknown slugs — the P2025 check
  via `String(error)` did not survive the v7 error rendering; replaced with
  `deleteMany` + count.
- Ported `tests/project-api.test.mjs` to the DB (own `project_test` database
  to avoid truncation races with the portfolio suite).
- Verified: consistency across legacy API, portfolio API, and server-rendered
  pages; persistence across `docker compose restart` (named volume);
  clean-environment setup on a fresh database (`migrate deploy` + seed);
  secrets hygiene (token value never in client bundles or image).

## Phase P0.6 — Documentation & readiness (this commit)
- Seed made non-destructive (fill-gaps-only upserts) and verified: an admin
  edit survives a seed rerun; parity restored afterwards.
- README rewritten (fresh-clone setup, env vars, Docker, migrations, tests,
  URLs); architecture + workflows documented; submission checklist added.
