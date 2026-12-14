export const inputClasses =
  "w-full rounded-lg border border-navy/20 bg-white px-4 py-2.5 text-charcoal placeholder:text-zinc-400 focus:border-racing-orange focus:outline-none focus:ring-2 focus:ring-racing-orange/30";

export const labelClasses = "text-sm font-semibold text-charcoal";

export const buttonClasses =
  "inline-flex h-11 w-fit items-center justify-center rounded-full bg-racing-orange px-6 text-sm font-semibold text-charcoal transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-racing-orange";

export const ghostButtonClasses =
  "inline-flex h-11 items-center justify-center rounded-full border border-navy/20 px-5 text-sm font-semibold text-charcoal transition-colors hover:border-racing-orange disabled:cursor-not-allowed disabled:opacity-60";

export const dangerButtonClasses =
  "rounded-full bg-racing-red px-3 py-1 text-xs font-semibold text-white/80 transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:opacity-60";

export const editButtonClasses =
  "rounded-full border border-navy/20 px-3 py-1 text-xs font-semibold text-charcoal transition-colors hover:border-racing-orange disabled:cursor-not-allowed disabled:opacity-60";

export type ExperienceType = "WORK" | "EDUCATION" | "EXHIBITION";
export type EvidenceKind = "LINK" | "DOCUMENT" | "IMAGE" | "REPOSITORY";

export type Experience = {
  id: string;
  type: ExperienceType;
  role: string;
  org: string;
  period: string;
  summary: string | null;
  projectCount: number;
};

export type Skill = {
  id: string;
  name: string;
  category: string;
  projectCount: number;
  evidenceCount: number;
};

export type Evidence = {
  id: string;
  title: string;
  kind: EvidenceKind;
  url: string | null;
  description: string | null;
  projectId: string | null;
  skillId: string | null;
  project: { slug: string; title: string } | null;
  skill: { name: string } | null;
};

export type Project = {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  description: string;
  focusAreas: string[];
  href: string;
  background: string | null;
  objectives: string[];
  approach: string[];
  experienceId: string | null;
  experience: Experience | null;
  skills: Array<{ id: string; note: string | null; skill: Skill }>;
  evidence: Evidence[];
};

export type AdminApi = (
  path: string,
  options?: RequestInit,
) => Promise<{ status: number; ok: boolean; body: Record<string, unknown> }>;

export function linesToList(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function listToLines(value: string[]): string {
  return value.join("\n");
}
