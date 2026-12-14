# Final Project Submission Checklist (rubric v1.0.0 alignment)

Repo: `yanjunhe-portfolio` · Branch: `final/main` · Stack: Next.js 16 · React 19 · TypeScript · PostgreSQL 18 (Docker Compose) · Prisma 7

## 1. Database & ORM
- [x] PostgreSQL running through Docker Compose with persistent named volume
- [x] Prisma 7 (stable) with `prisma/schema.prisma`, typed client, config file
- [x] Initial migration committed (`prisma/migrations/20261213234853_init`)
- [x] Three-plus meaningfully related models: **Experience, Project, Skill, Evidence** (+ `ProjectSkill` join), with PKs, FKs, unique constraints, indexes
- [x] Optional relationships allowed (projects may exist without an experience)

## 2. Required workflows
- [x] **Admin:** create / edit / delete / **link** Experience, Project, Skill, Evidence — `/admin/portfolio` (token-protected writes)
- [x] **Visitor:** search + explore projects with related Experience, Skills, Evidence — `/explorer` (public reads)
- [x] Both workflows share one PostgreSQL source through Next.js APIs and Prisma

## 3. Preserved midterm functionality
- [x] All midterm pages, design, and components untouched
- [x] Blogs, Contacts, Milestones: JSON stores and API contracts unchanged
- [x] Job Tracker: LocalStorage behavior unchanged
- [x] `/api/projects` contract identical (same routes, slugs, response shapes) — now DB-backed
- [x] 104 pre-existing tests still pass unmodified (except the project suite ported to the DB store)

## 4. Quality gates (final run)
- [x] `npm test` — **114/114 pass** (9 suites)
- [x] `npx tsc --noEmit` — clean
- [x] `npm run lint` — clean
- [x] `npm run build` — production build succeeds
- [x] `npx prisma validate` / `migrate status` — valid, in sync
- [x] `npm run db:parity` — seeded projects match `data/projects.json` exactly

## 5. Security & privacy
- [x] Admin writes require `ADMIN_API_TOKEN` (timing-safe); unset → 503, wrong → 401
- [x] Token value never in client bundles or Docker image; `.env` gitignored + dockerignored
- [x] No private contact data, job applications, or invented URLs in seed data
- [x] `/admin/*` pages `noindex`

## 6. Documentation
- [x] `README.md` — fresh-clone setup, env vars, Docker Compose (+ port 3000 note), migrations, seed policy, tests, URLs
- [x] `docs/database-design.md` — ERD (Mermaid), relationships, constraints, security notes, risks
- [x] `docs/architecture.md` — system diagram + both workflows' data paths (React → Next.js API → Prisma → PostgreSQL)
- [x] `docs/development-log.md` — real Viber development history and debugging decisions
- [x] `docs/viber-development-review.md` — midterm development evidence (preserved)

## 7. Known trade-offs (documented, accepted)
- Integration tests require Docker Postgres (isolated per-suite databases)
- Shared-token admin auth, not user accounts
- Job tracker still LocalStorage (deferred per plan); AI integration deferred
- Contact submissions are publicly readable via `GET /api/contacts` and on
  `/admin/contacts` (preserved midterm contract). Protection relies on the
  token-gated **write** endpoints, not on `noindex` or menu omission — gating
  contact reads is a recommended P2 follow-up.
- The Management menu section lists admin page URLs by design (P1 navigation
  spec); the pages hold no secrets and all mutations are token-protected.

---

# Video demonstration outline (~6–8 min)

1. **Intro (30s)** — repo on GitHub, branch `final/main`; open README; note midterm features preserved.
2. **Architecture walkthrough (60s)** — `docs/architecture.md`: React → Next.js API → Prisma → PostgreSQL; ERD from `docs/database-design.md`.
3. **Fresh setup proof (60s)** — `docker compose up --build` (or `db:up` + `db:setup`), show healthy containers, then `npm run db:relcheck` + `db:parity` outputs.
4. **Admin workflow (2 min)** — `/admin/portfolio`: unlock with token → create an Experience and a Skill → create a Project → link experience + skills + evidence → edit fields → show the record live on `/projects` and the homepage → delete it (show evidence surviving unlinked).
5. **Visitor workflow (2 min)** — `/explorer`: search "delivery" → skill filter (Python) → open related evidence and the case-study page; show empty state and loading indicator.
6. **Security & validation (60s)** — attempt a write without token (401 in devtools); submit invalid data (422 field errors); show token absent from client bundles.
7. **Persistence & tests (60s)** — create a record, `docker compose restart`, record still there; run `npm test` (114 pass), `npm run build`.
8. **Close (30s)** — deferred items (AI assistant, advanced navigation) and where the plan lives (docs).
