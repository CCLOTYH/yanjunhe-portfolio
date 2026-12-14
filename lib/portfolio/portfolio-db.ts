import { db } from "../../src/prisma/db.ts";
import type { Prisma } from "../../src/generated/prisma/client.ts";
import type {
  Evidence,
  EvidenceInput,
  EvidencePatch,
  Experience,
  ExperienceInput,
  ExperiencePatch,
  ProjectInput,
  ProjectPatch,
  ProjectWithRelations,
  Skill,
  SkillInput,
  SkillPatch,
} from "./portfolio-validation.ts";
import { slugify } from "./portfolio-validation.ts";

const projectInclude = {
  experience: true,
  skills: { include: { skill: true }, orderBy: { skill: { name: "asc" as const } } },
  evidence: { orderBy: { createdAt: "asc" as const } },
} as const;

export type DbResult<T> = { status: "ok"; data: T } | { status: "notFound" } | { status: "invalidRef"; field: string; message: string };

function ok<T>(data: T): DbResult<T> {
  return { status: "ok", data };
}

function notFound(): DbResult<never> {
  return { status: "notFound" };
}

function invalidRef(field: string, message: string): DbResult<never> {
  return { status: "invalidRef", field, message };
}

export async function listExperiences(): Promise<Array<Experience & { projectCount: number }>> {
  const experiences = await db.experience.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: { _count: { select: { projects: true } } },
  });
  return experiences.map(({ _count, ...experience }) => ({ ...experience, projectCount: _count.projects }));
}

export async function createExperience(input: ExperienceInput): Promise<Experience> {
  return db.experience.create({ data: input });
}

export async function updateExperience(id: string, patch: ExperiencePatch): Promise<DbResult<Experience>> {
  const existing = await db.experience.findUnique({ where: { id } });
  if (!existing) return notFound();
  const updated = await db.experience.update({ where: { id }, data: patch });
  return ok(updated);
}

export async function deleteExperience(id: string): Promise<DbResult<null>> {
  const existing = await db.experience.findUnique({ where: { id } });
  if (!existing) return notFound();
  await db.experience.delete({ where: { id } });
  return ok(null);
}

export async function listSkills(): Promise<Array<Skill & { projectCount: number; evidenceCount: number }>> {
  const skills = await db.skill.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: { _count: { select: { projects: true, evidence: true } } },
  });
  return skills.map(({ _count, ...skill }) => ({ ...skill, projectCount: _count.projects, evidenceCount: _count.evidence }));
}

export async function createSkill(input: SkillInput): Promise<Skill> {
  return db.skill.create({ data: input });
}

export async function updateSkill(id: string, patch: SkillPatch): Promise<DbResult<Skill>> {
  const existing = await db.skill.findUnique({ where: { id } });
  if (!existing) return notFound();
  const updated = await db.skill.update({ where: { id }, data: patch });
  return ok(updated);
}

export async function deleteSkill(id: string): Promise<DbResult<null>> {
  const existing = await db.skill.findUnique({ where: { id } });
  if (!existing) return notFound();
  await db.skill.delete({ where: { id } });
  return ok(null);
}

export async function listEvidence(filters: { projectId?: string; skillId?: string } = {}): Promise<
  Array<Evidence & { project: { slug: string; title: string } | null; skill: { name: string } | null }>
> {
  return db.evidence.findMany({
    where: {
      projectId: filters.projectId,
      skillId: filters.skillId,
    },
    orderBy: { createdAt: "desc" },
    include: { project: { select: { slug: true, title: true } }, skill: { select: { name: true } } },
  });
}

export async function createEvidence(input: EvidenceInput): Promise<DbResult<Evidence>> {
  if (input.projectId !== null && (await db.project.findUnique({ where: { id: input.projectId } })) === null) {
    return invalidRef("projectId", "Evidence links to an unknown project.");
  }
  if (input.skillId !== null && (await db.skill.findUnique({ where: { id: input.skillId } })) === null) {
    return invalidRef("skillId", "Evidence links to an unknown skill.");
  }
  const created = await db.evidence.create({ data: input });
  return ok(created);
}

export async function updateEvidence(id: string, patch: EvidencePatch): Promise<DbResult<Evidence>> {
  const existing = await db.evidence.findUnique({ where: { id } });
  if (!existing) return notFound();
  if (patch.projectId !== undefined && patch.projectId !== null) {
    if ((await db.project.findUnique({ where: { id: patch.projectId } })) === null) {
      return invalidRef("projectId", "Evidence links to an unknown project.");
    }
  }
  if (patch.skillId !== undefined && patch.skillId !== null) {
    if ((await db.skill.findUnique({ where: { id: patch.skillId } })) === null) {
      return invalidRef("skillId", "Evidence links to an unknown skill.");
    }
  }
  const updated = await db.evidence.update({ where: { id }, data: patch });
  return ok(updated);
}

export async function deleteEvidence(id: string): Promise<DbResult<null>> {
  const existing = await db.evidence.findUnique({ where: { id } });
  if (!existing) return notFound();
  await db.evidence.delete({ where: { id } });
  return ok(null);
}

export type ProjectFilters = { q?: string; skillId?: string; experienceId?: string };

export async function listProjects(filters: ProjectFilters = {}): Promise<ProjectWithRelations[]> {
  const q = filters.q?.trim();

  let focusAreaFilter: { focusAreas: { hasSome: string[] } } | undefined;
  if (q) {
    const allAreas = await db.project.findMany({ select: { focusAreas: true } });
    const matching = [...new Set(allAreas.flatMap((project) => project.focusAreas))].filter((area) =>
      area.toLowerCase().includes(q.toLowerCase()),
    );
    if (matching.length > 0) {
      focusAreaFilter = { focusAreas: { hasSome: matching } };
    }
  }

  return db.project.findMany({
    where: {
      OR: q
        ? [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            ...(focusAreaFilter ? [focusAreaFilter] : []),
          ]
        : undefined,
      skills: filters.skillId ? { some: { skillId: filters.skillId } } : undefined,
      experienceId: filters.experienceId === undefined ? undefined : filters.experienceId,
    },
    orderBy: { number: "asc" },
    include: projectInclude,
  });
}

export async function getProjectBySlug(slug: string): Promise<ProjectWithRelations | null> {
  return db.project.findUnique({ where: { slug }, include: projectInclude });
}

async function uniqueSlug(base: string): Promise<string> {
  let candidate = base.length > 0 ? base : "project";
  let suffix = 2;
  while ((await db.project.findUnique({ where: { slug: candidate } })) !== null) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function nextProjectNumber(): Promise<string> {
  const count = await db.project.count();
  return String(count + 1).padStart(2, "0");
}

export async function createProject(input: ProjectInput): Promise<DbResult<ProjectWithRelations>> {
  if (input.experienceId !== null && (await db.experience.findUnique({ where: { id: input.experienceId } })) === null) {
    return invalidRef("experienceId", "Project links to an unknown experience.");
  }
  const slug = await uniqueSlug(input.slug ?? slugify(input.title));
  const number = input.number ?? (await nextProjectNumber());
  const created = await db.project.create({
    data: {
      slug,
      number,
      category: input.category,
      title: input.title,
      description: input.description,
      focusAreas: input.focusAreas,
      href: `/projects/${slug}`,
      background: input.background,
      objectives: input.objectives,
      approach: input.approach,
      experienceId: input.experienceId,
    },
    include: projectInclude,
  });
  return ok(created);
}

export async function updateProject(id: string, patch: ProjectPatch): Promise<DbResult<ProjectWithRelations>> {
  const existing = await db.project.findUnique({ where: { id } });
  if (!existing) return notFound();

  if (patch.experienceId !== undefined && patch.experienceId !== null) {
    if ((await db.experience.findUnique({ where: { id: patch.experienceId } })) === null) {
      return invalidRef("experienceId", "Project links to an unknown experience.");
    }
  }

  const { skillIds, ...scalarPatch } = patch;

  if (skillIds !== undefined) {
    if (skillIds.length > 0) {
      const skills = await db.skill.findMany({ where: { id: { in: skillIds } }, select: { id: true } });
      if (skills.length !== new Set(skillIds).size) {
        return invalidRef("skillIds", "One or more skills do not exist.");
      }
    }
  }

  await db.$transaction(async (tx) => {
    const { experienceId, ...fields } = scalarPatch;
    await tx.project.update({
      where: { id },
      data: {
        ...fields,
        ...(experienceId === undefined ? {} : { experienceId }),
      } satisfies Prisma.ProjectUncheckedUpdateInput,
    });
    if (skillIds !== undefined) {
      await tx.projectSkill.deleteMany({ where: { projectId: id } });
      if (skillIds.length > 0) {
        await tx.projectSkill.createMany({
          data: skillIds.map((skillId) => ({ projectId: id, skillId })),
        });
      }
    }
  });

  const updated = await db.project.findUnique({ where: { id }, include: projectInclude });
  return updated === null ? notFound() : ok(updated);
}

export async function deleteProject(id: string): Promise<DbResult<null>> {
  const existing = await db.project.findUnique({ where: { id } });
  if (!existing) return notFound();
  await db.project.delete({ where: { id } });
  return ok(null);
}
