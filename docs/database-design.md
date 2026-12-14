# Database Design — ISBA 2438 Final Project

PostgreSQL 18 (Docker Compose) + Prisma ORM 7 (stable). Schema: `prisma/schema.prisma`.

## ERD

```mermaid
erDiagram
    EXPERIENCE ||--o{ PROJECT : "delivered during"
    PROJECT ||--o{ EVIDENCE : "supported by"
    SKILL ||--o{ EVIDENCE : "demonstrated by"
    PROJECT ||--o{ PROJECT_SKILL : ""
    SKILL ||--o{ PROJECT_SKILL : ""

    EXPERIENCE {
        string id PK "cuid"
        enum type "WORK | EDUCATION | EXHIBITION"
        string role
        string org
        string period
        string summary
        datetime createdAt
        datetime updatedAt
    }
    PROJECT {
        string id PK "cuid"
        string slug UK "preserved from data/projects.json"
        string number
        string category
        string title
        string description
        stringArray focusAreas
        string href
        string background
        stringArray objectives
        stringArray approach
        string experienceId FK "nullable"
        datetime createdAt
        datetime updatedAt
    }
    SKILL {
        string id PK "cuid"
        string name UK
        string category
        datetime createdAt
        datetime updatedAt
    }
    PROJECT_SKILL {
        string projectId PK, FK
        string skillId PK, FK
        string note "nullable"
    }
    EVIDENCE {
        string id PK "cuid"
        string title
        enum kind "LINK | DOCUMENT | IMAGE | REPOSITORY"
        string url "nullable"
        string description "nullable"
        string projectId FK "nullable"
        string skillId FK "nullable"
        datetime createdAt
        datetime updatedAt
    }
```

## Relationships

| Relationship | Cardinality | Notes |
|---|---|---|
| Experience → Project | 1 — 0..n | `Project.experienceId` is **nullable**: a Project can exist without an Experience (e.g. `c103-last-mile-delivery`). On Experience delete, FK is set null (Prisma default for optional relations). |
| Project ↔ Skill | m — n | Explicit `ProjectSkill` join table, composite PK `(projectId, skillId)`, cascade delete both ways. |
| Project → Evidence | 1 — 0..n | `Evidence.projectId` nullable; unlinking never deletes the evidence row. |
| Skill → Evidence | 1 — 0..n | `Evidence.skillId` nullable (e.g. certification/model-evaluation notes). An Evidence row may attach to a project, a skill, or both. |

## Keys & constraints

- **Primary keys:** `cuid()` strings on all four entities; composite PK on `ProjectSkill`.
- **Unique:** `Project.slug` (source of truth for existing URLs), `Skill.name`, `Experience(org, role)`.
- **Foreign keys:** `Project.experienceId`, `ProjectSkill.projectId/skillId`, `Evidence.projectId/skillId` — all with explicit referential actions (cascade only on the join table; optional FKs set null).
- **Indexes:** `Experience.type`, `Project.experienceId`, `ProjectSkill.skillId`, `Evidence.projectId`, `Evidence.skillId`.

## Migration & seed

```bash
npm run db:up        # docker compose up -d db (postgres:18-alpine, named volume)
npm run db:migrate   # prisma migrate dev
npm run db:seed      # prisma db seed -> tsx prisma/seed.ts (idempotent upserts)
npm run db:smoke     # connectivity + raw read/write through Prisma client
npm run db:relcheck  # relational query verification (see below)
```

- Migration history lives in `prisma/migrations/` (first: `20261213234853_init`).
- Seed is **repeatable** (upsert by unique keys) and uses **public portfolio data only**:
  the two published projects (`data/projects.json`, slugs/content preserved verbatim)
  and the public bio content (education, roles, skill groups from `/about-me`).
  It seeds **no** contact submissions, job applications, or other private data.
  Evidence uses only internal portfolio URLs — no invented external links.

## Seed contents (current)

| Table | Rows |
|---|---|
| Experience | 5 (3 work, 2 education) |
| Project | 2 (slugs `c103-last-mile-delivery`, `cc-lot-website`) |
| Skill | 26 (5 categories) |
| ProjectSkill | 15 (12 links for C103, 3 for CC-LOT) |
| Evidence | 3 (2 case-study links, 1 skill-linked document) |

## Verified relational queries

`scripts/db-relcheck.ts` runs `include` queries across every relationship:
Project+Experience (linked and NULL cases), Project+Skills, Project+Evidence,
Skill+Projects, Skill+Evidence — see P0.3 report output.
