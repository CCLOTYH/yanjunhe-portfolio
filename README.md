# yanjunhe-portfolio

Personal portfolio website for Yanjun He, Business Analytics graduate student at Santa Clara University. Built with [Next.js](https://nextjs.org) (App Router) and TypeScript for ISBA2438 Assignment 2, the midterm, and the final project.

- **Midterm:** JSON-file stores, LocalStorage job tracker, REST milestone manager.
- **Final:** PostgreSQL + Prisma ORM + Docker Compose; portfolio content
  (Experience, Project, Skill, Evidence) lives in the database, with an admin
  content manager and a public Portfolio Explorer.

## Quick start (fresh clone)

Prerequisites: Node.js ≥ 20 (developed on v26), Docker Desktop (or any Docker engine + Compose v2).

```bash
npm install                 # installs dependencies
npx prisma generate         # generate the Prisma client (output is gitignored)
cp .env.example .env        # then set DATABASE_URL and ADMIN_API_TOKEN
npm run db:up               # docker compose up -d db (PostgreSQL 18, persistent volume)
npm run db:setup            # prisma migrate deploy + prisma db seed (safe, idempotent)
npm run dev                 # http://localhost:3000
```

Production: `npm run build && npm run start`, or run the whole stack in Docker:
`docker compose up --build` (Next.js on **localhost:3000** + PostgreSQL; see the
port note below).

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `.env` (gitignored) | PostgreSQL connection string used by Prisma (app, migrations, seed, tests) |
| `ADMIN_API_TOKEN` | `.env` (gitignored) | Required by Blog, Project, Milestone, and final-project API writes, plus contact reads/updates/deletes; unset = protected operations disabled (503) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `docker-compose.yml` env or `.env` | Compose defaults: `portfolio` / `portfolio_dev` / `portfolio` |
| `CONTACTS_DATA_DIR` / `BLOGS_DATA_DIR` / `MILESTONES_DATA_DIR` | test env only | Redirect legacy JSON stores (used by tests) |

Never commit `.env`. `.env.example` documents every variable with placeholders.

## Docker Compose

`docker compose up --build` starts both services:

- `db` — `postgres:18-alpine`, data on the named volume `portfolio-postgres-data`
  (survives restarts and rebuilds), healthcheck on `pg_isready`.
- `app` — multi-stage build (`Dockerfile`, Node 22 alpine, Next.js standalone
  output), connects to `db` via the Compose network, and waits for the healthcheck.
  Compose bind-mounts the checkout's `./data` directory at `/app/data`.
  Contact, blog, and milestone JSON remain on the host across app restarts,
  container replacement, and image rebuilds.

Existing host JSON files are used as-is. With a fresh checkout, a missing store
reads as an empty list and the first successful write creates its file. Copy
any recoverable JSON off an older unmounted app container before replacing it.
If a file already exists on the host, inspect and reconcile the two copies
before importing records. Back up the three JSON files as well as the PostgreSQL
volume. Run only one writer against the JSON directory at a time.

**Port 3000 conflict:** the app service binds host port 3000. If a local
development server is already running there (`npm run dev`), either stop it or
run the container on another port, e.g.
`docker compose run -d --rm -p 3001:3000 app`.

## Prisma migrations & seed

- Schema: `prisma/schema.prisma` — models `Experience`, `Project`, `Skill`,
  `Evidence` (+ `ProjectSkill` join). See
  [`docs/database-design.md`](docs/database-design.md) for the ERD and rules.
- `npm run db:migrate` — create/apply a migration in development.
- `npm run db:setup` — apply all migrations and seed (clean environments).
- `npm run db:seed` — idempotent seed: **creates missing records only**; it
  never overwrites existing rows, so admin edits survive a seed rerun. Source
  data is public portfolio content only (no contacts, no job applications).
- `npm run db:smoke` — connectivity + raw read/write check.
- `npm run db:relcheck` — relational query verification.
- `npm run db:parity` — verify seeded projects still match `data/projects.json`.

## Routes

All pages are reachable from the fullscreen navigation menu (the header's
**Menu** button): a split-screen overlay with numbered links grouped into
Portfolio, Projects, Tools, and Management sections, a hover/focus preview
panel, Escape-to-close, focus management, and reduced-motion support.

- `/` — landing page (hero, about, toolbox, featured work from the project store, contact CTA)
- `/about-me` — education, industry exhibitions, experience, skills, languages, interests
- `/projects` — projects listing, read live from PostgreSQL (Prisma)
- `/projects/[slug]` — dynamic project detail pages (`force-dynamic`); unknown slugs return 404 via `notFound()`
- `/explorer` — **final:** public Portfolio Explorer; search projects and explore related Experience, Skills, and Evidence
- `/contact-me-server-form` — contact page with a Server Action form
- `/contact-me` — contact page submitting to the contact API (same storage)
- `/blogs` — public blog list (reads the blog API with `cache: "no-store"`)
- `/blogs/[slug]` — public blog detail pages; unknown slugs return HTTP 404
- `/blog-posts` — redirects to `/blogs`
- `/job-tracker` — midterm: job application tracker saved in browser LocalStorage
- `/milestones` — midterm: project milestone manager (REST API + server-side JSON)
- `/admin/portfolio` — **final:** admin manager for Experience, Project, Skill, and Evidence + relationship linking (token-protected writes)
- `/admin/blogs` — admin page to publish, edit, and delete blog posts
- `/admin/contacts` — midterm: admin page to view, edit, and delete contact submissions
- `/admin/projects` — admin page to create, edit, and delete projects (now writes to PostgreSQL)

## Midterm features

### Job Application Tracker (`/job-tracker`)

Add applications (company, job title, status, notes) saved to browser
LocalStorage under the key `job-tracker.applications.v1`
(`lib/job-tracker-storage.ts`). Entries survive a page refresh, are exposed to
React through `useSyncExternalStore` (subscribe/getSnapshot/getServerSnapshot),
and empty or corrupted LocalStorage data is handled without breaking the page.
Covered by `tests/job-tracker-storage.test.mjs`.

### Project Milestone Manager (`/milestones`)

Manage milestones (title, description, due date, priority, status) through the
`/api/milestones` REST API backed by `data/milestones.json`. The parent
component `components/milestone-manager.tsx` fetches from the API and passes
data and handlers as props to the reusable children
`components/milestone-form.tsx` and `components/milestone-list.tsx`.

### Contact, blog, and project CRUD

All four resources (contacts, blogs, projects, milestones) support full CRUD
through their API routes. Projects use PostgreSQL through Prisma; contacts,
blogs, and milestones use server-side JSON files with atomic writes
(temp file + rename) and an in-process write queue. Slugs/ids are stable
identifiers: editing a blog title or project title never changes its URL.
Edits are visible on the public pages after a refresh.

## API endpoints

| Endpoint | Methods | Notes |
| --- | --- | --- |
| `/api/contacts` | GET, POST, PATCH, DELETE | `id` query parameter for PATCH/DELETE; **GET/PATCH/DELETE require `ADMIN_API_TOKEN`** (P1.2 hotfix) — POST stays public so both contact forms work |
| `/api/contact` | POST | original single-purpose endpoint (unchanged) |
| `/api/blogs` | GET, POST, PATCH, DELETE | Public GET; writes require admin token; `slug` query parameter for PATCH/DELETE; slug is stable |
| `/api/projects` | GET, POST, PATCH, DELETE | `slug` query parameter; slug and `href` generated on POST, immutable on PATCH — **backed by PostgreSQL via Prisma**; public GET, writes require admin token |
| `/api/milestones` | GET, POST, PUT, PATCH, DELETE | Public GET for the milestone demo; writes require admin token; `id` query parameter; PUT = full update, PATCH = partial update |
| `/api/experiences` | GET, POST, PATCH, DELETE | **final:** writes require `ADMIN_API_TOKEN` |
| `/api/skills` | GET, POST, PATCH, DELETE | **final:** writes require `ADMIN_API_TOKEN` |
| `/api/evidence` | GET (`?projectId=`, `?skillId=`), POST, PATCH, DELETE | **final:** writes require `ADMIN_API_TOKEN` |
| `/api/portfolio/projects` | GET (`?q=`, `?skillId=`, `?experienceId=`), POST, PATCH, DELETE | **final:** relationship management (`experienceId`, `skillIds`); writes require `ADMIN_API_TOKEN` |

Blog, Project, and Milestone reads intentionally remain public for the existing
visitor pages. Milestones are public demo content, **not private operational
storage**; do not store confidential plans there. Private milestone reads would
require a separately approved access-policy change. Contact submissions are
private: GET/PATCH/DELETE remain admin-only, while POST stays public.

Protected operations accept `x-admin-token` or `Authorization: Bearer …` and
return `{ ok: false, error }` with **401** for a missing/rejected token or **503**
when `ADMIN_API_TOKEN` is unset. Authorization runs before validation and storage.
The Blog admin, Project admin, and Milestone manager provide a password field
for writes; that token is held only in component memory and cleared on rejection
or unmount. Docker Compose passes the configured token to the app at runtime.

For authorized requests, semantics shared by all four: valid creates return **201**, updates **200**,
deletes **200**; missing id/slug **400**; unknown id/slug **404**; invalid
payloads **422** with per-field errors; malformed JSON bodies **400**; storage
failures **500** without overwriting existing data. Every request is logged
server-side as `[api] <timestamp> <METHOD> <route> -> <status> id=…` (see
`lib/api-logger.ts`) so traffic is auditable in the server console.

## Contact Form flow

The site has two contact pages that store to the same file:

- `/contact-me-server-form` renders a client form (`components/contact-form.tsx`)
  wired through `useActionState` to the Server Action `submitContact`
  (`app/contact-me-server-form/actions.ts`).
- `/contact-me` renders a fetch-based form (`components/contact-form-fetch.tsx`)
  that POSTs JSON to `/api/contacts` (the endpoint for the planned lifecycle visualization).
- `/api/contact` is a legacy POST alias using the same `handleContactPost` handler.
  The Server Action calls validation/storage directly; it does not POST to either API.

Both paths share validation and storage:

1. `validateContact` (`lib/contact-validation.ts`) — pure, server-side rules:
   trim inputs; nonempty name/message; email must contain exactly one `@`, no
   whitespace, and a dotted domain with nonempty labels.
2. Invalid input returns per-field errors (re-displayed with the entered
   values); nothing is stored. The APIs return 422 with the same field errors.
3. Valid input is passed to `saveContact` (`lib/contact-store.ts`), queued in-process,
   and saved to `data/contacts.json` using a temporary file and atomic rename
   (not PostgreSQL and not email); the APIs
   return 201 on success and 500 on storage errors.
4. Success/failure feedback is rendered via `role="status"` / `role="alert"`.
5. Submissions can be reviewed, edited (PATCH), and removed (DELETE) at
   `/admin/contacts` (`components/contact-admin.tsx`).

## Data storage

| Store | Resource | Backend |
| --- | --- | --- |
| PostgreSQL `Project` table | portfolio projects (homepage, `/projects`, `/explorer`, both APIs) | **final:** authoritative source; survives container restarts |
| PostgreSQL `Experience` / `Skill` / `Evidence` / `ProjectSkill` | final-project portfolio content | authoritative source |
| `data/projects.json` | seed source for public project content | committed (no PII); parity-checked, not read at runtime |
| `data/contacts.json` | contact submissions | gitignored (personal data), JSON file |
| `data/blogs.json` | blog posts | gitignored (runtime data; reseedable), JSON file |
| `data/milestones.json` | milestones | gitignored (runtime data), JSON file |
| browser LocalStorage `job-tracker.applications.v1` | job tracker entries | per-browser, unchanged |

Legacy JSON stores validate strictly on read and write atomically (temp file +
rename, in-process write queue). `data/projects.json` remains committed so the
two original projects (`c103-last-mile-delivery`, `cc-lot-website`) can be
re-seeded on a fresh database with their URLs intact.

## Scripts

- `npm run dev` — start the development server
- `npm run dev:fresh` — clear the `.next` Turbopack cache, then start dev
- `npm run build` — create a production build
- `npm run start` — serve the production build
- `npm run lint` — run ESLint
- `npm run test` — run the full test suite (`node --test`; DB suites need Docker Postgres running)
- `npm run db:up` / `db:down` — start/stop the PostgreSQL container
- `npm run db:migrate` — create/apply a migration (development)
- `npm run db:setup` — apply migrations + seed (clean environments)
- `npm run db:seed` — idempotent, non-destructive seed
- `npm run db:smoke` / `db:relcheck` / `db:parity` — verification scripts
- `npm run seed:blogs` — create two sample blog posts for testing
- `npx tsc --noEmit` — TypeScript check

## Testing

`npm run test` currently passes **155 tests** across nine test files using
Node's built-in test runner (verified during the security handoff review):
contact storage, the contact API, contact CRUD, the blog API, blog
CRUD, the milestone API, the project API, job-tracker LocalStorage, and the
final-project portfolio API (`tests/portfolio-api.test.mjs`).

- **JSON-file suites** use isolated temp directories (`*_DATA_DIR` env vars);
  real data in `data/` is never modified.
- **Database suites** (`portfolio-api`, `project-api`) need Docker Postgres
  running. Each creates its own throwaway database (`portfolio_test`,
  `project_test`), applies migrations automatically, and truncates between
  tests. They cover admin-token authorization, full CRUD for all four
  models, relationship linking/unlinking, cascade and set-null behavior,
  search filters, slug/number generation, validation (422 field errors),
  and protocol errors (400/404).

## Final project documentation

- [`docs/database-design.md`](docs/database-design.md) — ERD, relationships, keys/constraints, seed policy, security notes, risks
- [`docs/architecture.md`](docs/architecture.md) — system architecture diagram and the two end-to-end workflows (admin + visitor) with the data path through React → Next.js APIs → Prisma → PostgreSQL
- [`docs/development-log.md`](docs/development-log.md) — Viber development history, decisions, and debugging evidence for the final project
- [`docs/submission-checklist.md`](docs/submission-checklist.md) — submission checklist and video demo outline

## Sample blog posts

`data/blogs.json` starts empty, so `/blogs` shows nothing on a fresh clone.
Run `npm run seed:blogs` to create two sample posts (they appear on `/blogs`
immediately). The script is safe to re-run: posts whose title already exists
are skipped, and existing posts are never overwritten or removed.

## Known limitations

- Runtime data files are local to the deploying machine; submissions are not
  emailed, backed up, or replicated.
- Legacy JSON stores serialize writes in-process only: correct for a
  single-server deployment, but multiple app instances could still interleave
  writes (last-rename-wins). PostgreSQL-backed content does not have this issue.
- The job tracker is per-browser (LocalStorage) and does not sync across
  devices (deferred for the final project).
- Admin write protection is a shared-token check, not user accounts/roles.
  Legacy Blog, Project, and Milestone writes now use the same check.
  Contact reads were also token-gated in P1.2 (`/admin/contacts` shows a lock
  screen until the admin token is entered).
- Focus-area search matches case-insensitively by scanning stored values;
  scalar-list filters in Prisma have no native case-insensitive mode.

## Development tools

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- PostgreSQL 18 (Docker Compose) + Prisma ORM 7
- ESLint (`eslint-config-next`) and Node's built-in test runner
- Developed interactively with the Viber Coding Agent — see
  [`docs/viber-development-review.md`](docs/viber-development-review.md)
  (midterm episodes) and [`docs/development-log.md`](docs/development-log.md)
  (final-project phases P0.1–P0.6)

## License

Released under the [MIT License](LICENSE).
