import type { Evidence, Experience, Project, ProjectSkill, Skill } from "../../src/generated/prisma/client.ts";

export type { Evidence, Experience, Project, ProjectSkill, Skill };

export type ExperienceType = "WORK" | "EDUCATION" | "EXHIBITION";
export type EvidenceKind = "LINK" | "DOCUMENT" | "IMAGE" | "REPOSITORY";

export type ProjectWithRelations = Project & {
  experience: Experience | null;
  skills: Array<Pick<ProjectSkill, "projectId" | "skillId" | "note"> & { skill: Skill }>;
  evidence: Evidence[];
};

export type ExperienceInput = {
  type: ExperienceType;
  role: string;
  org: string;
  period: string;
  summary: string | null;
};

export type ExperiencePatch = Partial<ExperienceInput>;

export type SkillInput = { name: string; category: string };
export type SkillPatch = Partial<SkillInput>;

export type EvidenceInput = {
  title: string;
  kind: EvidenceKind;
  url: string | null;
  description: string | null;
  projectId: string | null;
  skillId: string | null;
};

export type EvidencePatch = Partial<EvidenceInput>;

export type ProjectInput = {
  title: string;
  category: string;
  description: string;
  number: string | null;
  slug: string | null;
  focusAreas: string[];
  background: string | null;
  objectives: string[];
  approach: string[];
  experienceId: string | null;
};

export type ProjectPatch = Partial<
  Pick<ProjectInput, "title" | "category" | "description" | "focusAreas" | "background" | "objectives" | "approach">
> & {
  number?: string;
  experienceId?: string | null;
  skillIds?: string[];
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function stringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const items = value.map((item) => (typeof item === "string" ? item.trim() : ""));
  return items.every((item) => item.length > 0) ? items : null;
}

function optionalString(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const EXPERIENCE_TYPES: ExperienceType[] = ["WORK", "EDUCATION", "EXHIBITION"];
const EVIDENCE_KINDS: EvidenceKind[] = ["LINK", "DOCUMENT", "IMAGE", "REPOSITORY"];

export function isExperienceType(value: unknown): value is ExperienceType {
  return typeof value === "string" && (EXPERIENCE_TYPES as string[]).includes(value);
}

export function isEvidenceKind(value: unknown): value is EvidenceKind {
  return typeof value === "string" && (EVIDENCE_KINDS as string[]).includes(value);
}

export function isValidUrl(value: string): boolean {
  return /^\/(?!\/)/.test(value) || /^https?:\/\//.test(value);
}

export type FieldErrors = Record<string, string>;

export function validateExperience(raw: Record<string, unknown>): { ok: true; data: ExperienceInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const role = typeof raw.role === "string" ? raw.role.trim() : "";
  const org = typeof raw.org === "string" ? raw.org.trim() : "";
  const period = typeof raw.period === "string" ? raw.period.trim() : "";
  const type = raw.type === undefined ? "WORK" : raw.type;
  const summary = optionalString(raw.summary);

  if (!role) errors.role = "Please enter a role or degree.";
  if (!org) errors.org = "Please enter an organization or school.";
  if (!period) errors.period = "Please enter a period (e.g. January 2026 – June 2026).";
  if (!isExperienceType(type)) errors.type = "Type must be WORK, EDUCATION, or EXHIBITION.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { type: type as ExperienceType, role, org, period, summary: summary ?? null } };
}

export function validateExperiencePatch(raw: Record<string, unknown>): { ok: true; data: ExperiencePatch } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const data: ExperiencePatch = {};

  if (raw.role !== undefined) {
    const role = typeof raw.role === "string" ? raw.role.trim() : "";
    if (!role) errors.role = "Please enter a role or degree.";
    else data.role = role;
  }
  if (raw.org !== undefined) {
    const org = typeof raw.org === "string" ? raw.org.trim() : "";
    if (!org) errors.org = "Please enter an organization or school.";
    else data.org = org;
  }
  if (raw.period !== undefined) {
    const period = typeof raw.period === "string" ? raw.period.trim() : "";
    if (!period) errors.period = "Please enter a period.";
    else data.period = period;
  }
  if (raw.type !== undefined) {
    if (!isExperienceType(raw.type)) errors.type = "Type must be WORK, EDUCATION, or EXHIBITION.";
    else data.type = raw.type;
  }
  if (raw.summary !== undefined) {
    const summary = optionalString(raw.summary);
    if (summary === undefined) errors.summary = "Summary must be text.";
    else data.summary = summary;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data };
}

export function validateSkill(raw: Record<string, unknown>): { ok: true; data: SkillInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const category = typeof raw.category === "string" ? raw.category.trim() : "";

  if (!name) errors.name = "Please enter a skill name.";
  if (!category) errors.category = "Please enter a category.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, category } };
}

export function validateSkillPatch(raw: Record<string, unknown>): { ok: true; data: SkillPatch } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const data: SkillPatch = {};

  if (raw.name !== undefined) {
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (!name) errors.name = "Please enter a skill name.";
    else data.name = name;
  }
  if (raw.category !== undefined) {
    const category = typeof raw.category === "string" ? raw.category.trim() : "";
    if (!category) errors.category = "Please enter a category.";
    else data.category = category;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data };
}

export function validateEvidence(raw: Record<string, unknown>): { ok: true; data: EvidenceInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const kind = raw.kind === undefined ? "LINK" : raw.kind;
  const url = optionalString(raw.url);
  const description = optionalString(raw.description);
  const projectId = optionalString(raw.projectId);
  const skillId = optionalString(raw.skillId);

  if (!title) errors.title = "Please enter a title.";
  if (!isEvidenceKind(kind)) errors.kind = "Kind must be LINK, DOCUMENT, IMAGE, or REPOSITORY.";
  if (url !== undefined && url !== null && !isValidUrl(url)) {
    errors.url = "URL must start with / for site pages or http(s):// for external links.";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      title,
      kind: kind as EvidenceKind,
      url: url ?? null,
      description: description ?? null,
      projectId: projectId ?? null,
      skillId: skillId ?? null,
    },
  };
}

export function validateEvidencePatch(raw: Record<string, unknown>): { ok: true; data: EvidencePatch } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const data: EvidencePatch = {};

  if (raw.title !== undefined) {
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title) errors.title = "Please enter a title.";
    else data.title = title;
  }
  if (raw.kind !== undefined) {
    if (!isEvidenceKind(raw.kind)) errors.kind = "Kind must be LINK, DOCUMENT, IMAGE, or REPOSITORY.";
    else data.kind = raw.kind;
  }
  if (raw.url !== undefined) {
    const url = optionalString(raw.url);
    if (url === undefined) errors.url = "URL must be text.";
    else if (url !== null && !isValidUrl(url)) errors.url = "URL must start with / for site pages or http(s):// for external links.";
    else data.url = url;
  }
  if (raw.description !== undefined) {
    const description = optionalString(raw.description);
    if (description === undefined) errors.description = "Description must be text.";
    else data.description = description;
  }
  if (raw.projectId !== undefined) {
    const projectId = optionalString(raw.projectId);
    if (projectId === undefined) errors.projectId = "Project id must be text.";
    else data.projectId = projectId;
  }
  if (raw.skillId !== undefined) {
    const skillId = optionalString(raw.skillId);
    if (skillId === undefined) errors.skillId = "Skill id must be text.";
    else data.skillId = skillId;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data };
}

export function validateProject(raw: Record<string, unknown>): { ok: true; data: ProjectInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const category = typeof raw.category === "string" ? raw.category.trim() : "";
  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  const number = optionalString(raw.number);
  const slug = optionalString(raw.slug);
  const background = optionalString(raw.background);
  const experienceId = optionalString(raw.experienceId);
  const focusAreas = raw.focusAreas === undefined ? [] : stringList(raw.focusAreas);
  const objectives = raw.objectives === undefined ? [] : stringList(raw.objectives);
  const approach = raw.approach === undefined ? [] : stringList(raw.approach);

  if (!title) errors.title = "Please enter a title.";
  if (!category) errors.category = "Please enter a category.";
  if (!description) errors.description = "Please enter a description.";
  if (number !== undefined && number !== null && !/^\d{1,4}(-\d{1,4})?$/.test(number)) {
    errors.number = "Number should look like 01 or 02.";
  }
  if (slug !== undefined && slug !== null && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    errors.slug = "Slug may only use lowercase letters, numbers, and dashes.";
  }
  if (focusAreas === null) errors.focusAreas = "Focus areas must be a list of non-empty strings.";
  if (objectives === null) errors.objectives = "Objectives must be a list of non-empty strings.";
  if (approach === null) errors.approach = "Approach must be a list of non-empty strings.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      title,
      category,
      description,
      number: number ?? null,
      slug: slug ?? null,
      focusAreas: focusAreas ?? [],
      background: background ?? null,
      objectives: objectives ?? [],
      approach: approach ?? [],
      experienceId: experienceId ?? null,
    },
  };
}

export function validateProjectPatch(raw: Record<string, unknown>): { ok: true; data: ProjectPatch } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const data: ProjectPatch = {};

  if (raw.title !== undefined) {
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title) errors.title = "Please enter a title.";
    else data.title = title;
  }
  if (raw.category !== undefined) {
    const category = typeof raw.category === "string" ? raw.category.trim() : "";
    if (!category) errors.category = "Please enter a category.";
    else data.category = category;
  }
  if (raw.description !== undefined) {
    const description = typeof raw.description === "string" ? raw.description.trim() : "";
    if (!description) errors.description = "Please enter a description.";
    else data.description = description;
  }
  if (raw.number !== undefined) {
    const number = optionalString(raw.number);
    if (number === undefined || (number !== null && !/^\d{1,4}(-\d{1,4})?$/.test(number))) {
      errors.number = "Number should look like 01 or 02.";
    } else if (number !== null) data.number = number;
  }
  if (raw.focusAreas !== undefined) {
    const focusAreas = stringList(raw.focusAreas);
    if (focusAreas === null) errors.focusAreas = "Focus areas must be a list of non-empty strings.";
    else data.focusAreas = focusAreas;
  }
  if (raw.background !== undefined) {
    const background = optionalString(raw.background);
    if (background === undefined) errors.background = "Background must be text.";
    else data.background = background;
  }
  if (raw.objectives !== undefined) {
    const objectives = stringList(raw.objectives);
    if (objectives === null) errors.objectives = "Objectives must be a list of non-empty strings.";
    else data.objectives = objectives;
  }
  if (raw.approach !== undefined) {
    const approach = stringList(raw.approach);
    if (approach === null) errors.approach = "Approach must be a list of non-empty strings.";
    else data.approach = approach;
  }
  if (raw.experienceId !== undefined) {
    const experienceId = optionalString(raw.experienceId);
    if (experienceId === undefined) errors.experienceId = "Experience id must be text.";
    else data.experienceId = experienceId;
  }
  if (raw.skillIds !== undefined) {
    if (!Array.isArray(raw.skillIds) || !raw.skillIds.every((id) => typeof id === "string" && id.trim().length > 0)) {
      errors.skillIds = "Skill ids must be a list of non-empty strings.";
    } else {
      data.skillIds = (raw.skillIds as string[]).map((id) => id.trim());
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data };
}
