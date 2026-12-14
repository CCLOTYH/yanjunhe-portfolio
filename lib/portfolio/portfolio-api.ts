import {
  createEvidence,
  createExperience,
  createProject,
  createSkill,
  deleteEvidence,
  deleteExperience,
  deleteProject,
  deleteSkill,
  listEvidence,
  listExperiences,
  listProjects,
  listSkills,
  updateEvidence,
  updateExperience,
  updateProject,
  updateSkill,
  type DbResult,
} from "./portfolio-db.ts";
import { requireAdmin } from "./portfolio-auth.ts";
import {
  validateEvidence,
  validateEvidencePatch,
  validateExperience,
  validateExperiencePatch,
  validateProject,
  validateProjectPatch,
  validateSkill,
  validateSkillPatch,
} from "./portfolio-validation.ts";

function invalid(result: DbResult<unknown>): Response | null {
  if (result.status === "ok") return null;
  if (result.status === "notFound") {
    return Response.json({ ok: false, error: "Record not found." }, { status: 404 });
  }
  return Response.json({ ok: false, errors: { [result.field]: result.message } }, { status: 422 });
}

function refFailure(result: DbResult<unknown>): Response | null {
  if (result.status !== "invalidRef") return null;
  return Response.json({ ok: false, errors: { [result.field]: result.message } }, { status: 422 });
}

async function parseJsonBody(request: Request): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: Response.json({ ok: false, error: "Request body must be valid JSON." }, { status: 400 }) };
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, response: Response.json({ ok: false, error: "Request body must be a JSON object." }, { status: 400 }) };
  }
  return { ok: true, body: raw as Record<string, unknown> };
}

function idFrom(request: URLSearchParams): string | null {
  return request.get("id");
}

function refError(field: string, message: string): Response {
  return Response.json({ ok: false, errors: { [field]: message } }, { status: 422 });
}

export async function handleExperiencesGet(): Promise<Response> {
  return Response.json({ ok: true, experiences: await listExperiences() });
}

export async function handleExperiencesPost(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateExperience(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const experience = await createExperience(validated.data);
  return Response.json({ ok: true, experience }, { status: 201 });
}

export async function handleExperiencesPatch(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing experience id. Use ?id=<experienceId>." }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateExperiencePatch(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await updateExperience(id, validated.data);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true, experience: (result as { status: "ok"; data: unknown }).data });
}

export async function handleExperiencesDelete(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing experience id. Use ?id=<experienceId>." }, { status: 400 });
  }

  const result = await deleteExperience(id);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true });
}

export async function handleSkillsGet(): Promise<Response> {
  return Response.json({ ok: true, skills: await listSkills() });
}

export async function handleSkillsPost(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateSkill(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  try {
    const skill = await createSkill(validated.data);
    return Response.json({ ok: true, skill }, { status: 201 });
  } catch (error) {
    if (String(error).includes("P2002")) {
      return refError("name", "A skill with this name already exists.");
    }
    throw error;
  }
}

export async function handleSkillsPatch(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing skill id. Use ?id=<skillId>." }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateSkillPatch(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await updateSkill(id, validated.data);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true, skill: (result as { status: "ok"; data: unknown }).data });
}

export async function handleSkillsDelete(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing skill id. Use ?id=<skillId>." }, { status: 400 });
  }

  const result = await deleteSkill(id);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true });
}

export async function handleEvidenceGet(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const evidence = await listEvidence({
    projectId: params.get("projectId") ?? undefined,
    skillId: params.get("skillId") ?? undefined,
  });
  return Response.json({ ok: true, evidence });
}

export async function handleEvidencePost(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateEvidence(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await createEvidence(validated.data);
  const refFailureResponse = refFailure(result);
  return refFailureResponse ?? Response.json({ ok: true, evidence: (result as { status: "ok"; data: unknown }).data }, { status: 201 });
}

export async function handleEvidencePatch(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing evidence id. Use ?id=<evidenceId>." }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateEvidencePatch(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await updateEvidence(id, validated.data);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true, evidence: (result as { status: "ok"; data: unknown }).data });
}

export async function handleEvidenceDelete(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing evidence id. Use ?id=<evidenceId>." }, { status: 400 });
  }

  const result = await deleteEvidence(id);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true });
}

export async function handlePortfolioProjectsGet(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const projects = await listProjects({
    q: params.get("q") ?? undefined,
    skillId: params.get("skillId") ?? undefined,
    experienceId: params.get("experienceId") ?? undefined,
  });
  return Response.json({ ok: true, projects });
}

export async function handlePortfolioProjectsPost(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateProject(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await createProject(validated.data);
  const refFailureResponse = refFailure(result);
  return refFailureResponse ?? Response.json({ ok: true, project: (result as { status: "ok"; data: unknown }).data }, { status: 201 });
}

export async function handlePortfolioProjectsPatch(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing project id. Use ?id=<projectId>." }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateProjectPatch(parsed.body);
  if (!validated.ok) {
    return Response.json({ ok: false, errors: validated.errors }, { status: 422 });
  }

  const result = await updateProject(id, validated.data);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true, project: (result as { status: "ok"; data: unknown }).data });
}

export async function handlePortfolioProjectsDelete(request: Request): Promise<Response> {
  const unauthorized = requireAdmin(request);
  if (unauthorized) return unauthorized;

  const id = idFrom(new URL(request.url).searchParams);
  if (!id) {
    return Response.json({ ok: false, error: "Missing project id. Use ?id=<projectId>." }, { status: 400 });
  }

  const result = await deleteProject(id);
  const failure = invalid(result);
  return failure ?? Response.json({ ok: true });
}
