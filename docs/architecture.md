# System Architecture — ISBA 2438 Final Project

## System diagram

```mermaid
flowchart TB
    subgraph browser["Browser"]
        V["Visitor (React client components)<br/>PortfolioExplorer · BlogList · MilestoneManager · JobTracker"]
        A["Admin (React client components)<br/>PortfolioAdmin · token in sessionStorage"]
        LS[("LocalStorage<br/>job-tracker.applications.v1")]
        V --- LS
    end

    subgraph nextjs["Next.js 16 server (App Router)"]
        RSC["React Server Components<br/>/ · /projects · /projects/[slug] · /blogs/[slug]"]
        API["Route Handlers<br/>/api/portfolio/projects · /api/experiences · /api/skills · /api/evidence<br/>/api/projects · /api/blogs · /api/contacts · /api/milestones"]
        AUTH["portfolio-auth<br/>ADMIN_API_TOKEN check (timing-safe)"]
        VAL["validation modules<br/>400 / 422 semantics"]
        PSTORE["project-store (Prisma)<br/>contract-preserving mapper"]
        JSTORES["blog/contact/milestone stores<br/>(JSON files, atomic writes)"]
        (("data/blogs.json"))
        (("data/milestones.json"))
        (("data/contacts.json"))
    end

    subgraph docker["Docker Compose"]
        PG[("PostgreSQL 18<br/>named volume portfolio-postgres-data<br/>Experience · Project · Skill · Evidence · ProjectSkill")]
    end

    PRISMA["Prisma ORM 7<br/>schema.prisma · migrations · typed client"]

    V -->|"fetch (JSON)"| API
    A -->|"fetch + x-admin-token"| API
    RSC -->|"direct import"| PSTORE
    API --> AUTH
    AUTH --> VAL
    VAL -->|"final models"| PRISMA
    VAL -->|"legacy models"| JSTORES
    PSTORE --> PRISMA
    PRISMA --> PG
    JSTORES --> J1
    JSTORES --> J2
    JSTORES --> J3
    J1[("data/blogs.json")]
    J2[("data/milestones.json")]
    J3[("data/contacts.json")]
```

Deployment target: `docker compose up --build` runs both the Next.js app and
PostgreSQL; during development the app runs on the host (`npm run dev`) against
the containerized database (`npm run db:up`).

## Workflow 1 — Admin content management (end-to-end)

1. **React (admin UI):** `/admin/portfolio` renders `PortfolioAdmin` (client
   component). The admin token is kept in `sessionStorage` and attached as
   `x-admin-token` to every mutating request. Missing/rejected token → 401 →
   the UI re-locks and re-prompts.
2. **Next.js API:** `POST/PATCH/DELETE /api/experiences | /api/skills |
   /api/evidence | /api/portfolio/projects` first verify the token
   (`lib/portfolio/portfolio-auth.ts`, timing-safe compare, 503 when unconfigured).
3. **Validation:** `lib/portfolio/portfolio-validation.ts` trims/checks every
   field; invalid payloads return **422** with per-field errors that the UI
   renders in an alert banner. Malformed JSON → **400**.
4. **Relationship management:** project PATCH accepts `experienceId` (link/
   unlink) and `skillIds` (transactional replace of `ProjectSkill` rows);
   evidence PATCH/POST accepts `projectId`/`skillId`. Unknown references
   return **422**, never orphan foreign keys. Deleting an Experience unlinks
   its projects (set-null); deleting a Skill cascades its join rows.
5. **Prisma → PostgreSQL:** `lib/portfolio/portfolio-db.ts` executes the typed
   queries inside a transaction where needed; every table change is committed
   atomically and is immediately visible to all readers.
6. **Feedback:** the UI re-fetches all four lists; success renders a status
   notice; empty lists render empty states.

The same data path (with the identical database) serves the legacy admin
`/admin/projects` through the contract-preserving `lib/project-store.ts`.

## Workflow 2 — Visitor exploration (end-to-end)

1. **React (explorer UI):** `/explorer` renders `PortfolioExplorer` (client
   component). Typing debounces (250 ms) into
   `GET /api/portfolio/projects?q=…&skillId=…`; a skill dropdown filters via
   `skillId`.
2. **Next.js API:** the GET handler builds Prisma filters — case-insensitive
   `contains` across title/description/category/slug plus case-insensitive
   focus-area matching — and returns projects **with their related Experience,
   Skills (join rows + Skill), and Evidence** in one response. No token needed.
3. **Prisma → PostgreSQL:** a single `findMany` with `include` fetches the
   aggregate graph, ordered by display number.
4. **React rendering:** cards show the project, its linked experience (or an
   explicit "not linked" state), skill chips, and evidence entries (internal
   links via `next/link`, external via `a`); the project link opens the
   server-rendered `/projects/[slug]` case study, which reads the same
   PostgreSQL rows through `lib/project-store.ts`.
5. **States:** loading ("Loading projects…"), searching indicator, empty
   result panel, and an error alert (with retry guidance) when the API is
   unreachable — `aria-live` announces counts.

## Data ownership summary

| Content | Authoritative store | Written by |
| --- | --- | --- |
| Projects (portfolio content) | PostgreSQL `Project` | `/api/projects` + `/api/portfolio/projects` (same rows) |
| Experience / Skill / Evidence | PostgreSQL | final-project APIs |
| Blogs, Contacts, Milestones | JSON files | legacy APIs (unchanged) |
| Job applications | browser LocalStorage | job tracker UI (unchanged) |
