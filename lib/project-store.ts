import { db } from "../src/prisma/db.ts";

import type { Project, ProjectDetails } from "./projects";
import type { Prisma } from "../src/generated/prisma/client.ts";

type ProjectRow = Prisma.ProjectGetPayload<object>;

function toContract(row: ProjectRow): Project {
  return {
    slug: row.slug,
    number: row.number,
    category: row.category,
    title: row.title,
    description: row.description,
    focusAreas: row.focusAreas,
    href: row.href,
    details: {
      background: row.background ?? "",
      objectives: row.objectives,
      approach: row.approach,
    },
    updatedAt: row.updatedAt.toISOString(),
  };
}

function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "project";
}

export async function listProjects(): Promise<Project[]> {
  const rows = await db.project.findMany();
  return rows
    .map(toContract)
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
}

export async function createProject(
  input: Omit<Project, "slug" | "href" | "updatedAt">,
): Promise<Project> {
  const takenSlugs = new Set((await db.project.findMany({ select: { slug: true } })).map((row) => row.slug));
  const base = slugify(input.title);
  let slug = base;
  for (let n = 2; takenSlugs.has(slug); n += 1) {
    slug = `${base}-${n}`;
  }

  const created = await db.project.create({
    data: {
      slug,
      number: input.number,
      category: input.category,
      title: input.title,
      description: input.description,
      focusAreas: input.focusAreas,
      href: `/projects/${slug}`,
      background: input.details.background,
      objectives: input.details.objectives,
      approach: input.details.approach,
    },
  });
  return toContract(created);
}

type ProjectPatch = Partial<Omit<Project, "slug" | "href" | "details">> & {
  details?: Partial<ProjectDetails>;
};

export async function updateProject(
  slug: string,
  patch: ProjectPatch,
): Promise<Project | null> {
  const current = await db.project.findUnique({ where: { slug } });
  if (!current) {
    return null;
  }

  const { details, ...scalarPatch } = patch;
  const data: Prisma.ProjectUncheckedUpdateInput = {
    ...scalarPatch,
    updatedAt: new Date(),
  };
  if (details?.background !== undefined) {
    data.background = details.background;
  }
  if (details?.objectives !== undefined) {
    data.objectives = details.objectives;
  }
  if (details?.approach !== undefined) {
    data.approach = details.approach;
  }

  const updated = await db.project.update({ where: { slug }, data });
  return toContract(updated);
}

export async function deleteProject(slug: string): Promise<boolean> {
  const result = await db.project.deleteMany({ where: { slug } });
  return result.count > 0;
}

export type { ProjectDetails };
