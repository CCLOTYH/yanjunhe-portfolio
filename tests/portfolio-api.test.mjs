import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { beforeEach, test } from "node:test";

process.env.ADMIN_API_TOKEN = "test-admin-token";
process.env.DATABASE_URL = "postgresql://portfolio:portfolio_dev@localhost:5432/portfolio_test?schema=public";

const { Client } = await import("pg");

const adminClient = new Client({ connectionString: "postgresql://portfolio:portfolio_dev@localhost:5432/postgres" });
await adminClient.connect();
const existing = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = 'portfolio_test'");
if (existing.rowCount === 0) {
  await adminClient.query("CREATE DATABASE portfolio_test");
}
await adminClient.end();

execSync("npx prisma migrate deploy", {
  stdio: "pipe",
  env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
});

const { handlePortfolioProjectsDelete, handlePortfolioProjectsGet, handlePortfolioProjectsPatch, handlePortfolioProjectsPost } =
  await import("../lib/portfolio/portfolio-api.ts");
const { handleEvidenceGet, handleEvidencePost } = await import("../lib/portfolio/portfolio-api.ts");
const { handleExperiencesDelete, handleExperiencesGet, handleExperiencesPost } = await import("../lib/portfolio/portfolio-api.ts");
const { handleSkillsDelete, handleSkillsGet, handleSkillsPost } = await import("../lib/portfolio/portfolio-api.ts");
const { db } = await import("../src/prisma/db.ts");

const AUTH = { "x-admin-token": "test-admin-token" };
const JSON_HEADERS = { ...AUTH, "content-type": "application/json" };

function url(path, params = {}) {
  const search = new URLSearchParams(params).toString();
  return `http://localhost:3000${path}${search ? `?${search}` : ""}`;
}

async function createSkill(name, category = "Data & BI") {
  const response = await handleSkillsPost(
    new Request(url("/api/skills"), { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ name, category }) }),
  );
  assert.equal(response.status, 201);
  const body = await response.json();
  return body.skill;
}

async function createExperience(role, org = "Test Org") {
  const response = await handleExperiencesPost(
    new Request(url("/api/experiences"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ role, org, period: "January 2026 – June 2026", type: "WORK" }),
    }),
  );
  assert.equal(response.status, 201);
  const body = await response.json();
  return body.experience;
}

async function createProject(payload) {
  const response = await handlePortfolioProjectsPost(
    new Request(url("/api/portfolio/projects"), { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(payload) }),
  );
  assert.equal(response.status, 201);
  const body = await response.json();
  return body.project;
}

function testProject(overrides = {}) {
  return {
    title: "Network Optimization Study",
    category: "Academic Analytics Project",
    description: "A study of last-mile delivery network decisions.",
    focusAreas: ["Logistics", "Cost Efficiency"],
    ...overrides,
  };
}

test("write operations require the admin token", async () => {
  const post = await handleSkillsPost(
    new Request(url("/api/skills"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "SQL", category: "Data" }) }),
  );
  assert.equal(post.status, 401);
  const patch = await handlePortfolioProjectsPatch(new Request(url("/api/portfolio/projects", { id: "x" }), { method: "PATCH", headers: { "content-type": "application/json" }, body: "{}" }));
  assert.equal(patch.status, 401);
  const remove = await handlePortfolioProjectsDelete(new Request(url("/api/portfolio/projects", { id: "x" }), { method: "DELETE" }));
  assert.equal(remove.status, 401);

  const read = await handleSkillsGet();
  assert.equal(read.status, 200);
});

test("experience CRUD works and deleting an experience unlinks its projects", async () => {
  const experience = await createExperience("Analytics Practicum");
  const list = await handleExperiencesGet();
  const listBody = await list.json();
  assert.equal(listBody.experiences.length, 1);
  assert.equal(listBody.experiences[0].role, "Analytics Practicum");

  const project = await createProject(testProject({ title: "Linked Study" }));

  const link = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ experienceId: experience.id }),
    }),
  );
  assert.equal(link.status, 200);
  const linked = (await link.json()).project;
  assert.equal(linked.experienceId, experience.id);
  assert.equal(linked.experience.role, "Analytics Practicum");

  const unlink = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ experienceId: null }),
    }),
  );
  assert.equal(unlink.status, 200);
  assert.equal((await unlink.json()).project.experience, null);

  const remove = await handleExperiencesDelete(new Request(url("/api/experiences", { id: experience.id }), { method: "DELETE", headers: AUTH }));
  assert.equal(remove.status, 200);

  const after = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects")));
  const stillThere = (await after.json()).projects.find((item) => item.id === project.id);
  assert.ok(stillThere, "project survives experience deletion");
});

test("skill CRUD, project linking, and cascade cleanup", async () => {
  const skillA = await createSkill("Python", "Data & BI");
  const skillB = await createSkill("SQL", "Data & BI");
  const project = await createProject(testProject());

  const link = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ skillIds: [skillA.id, skillB.id] }),
    }),
  );
  assert.equal(link.status, 200);
  const linked = (await link.json()).project;
  assert.deepEqual(
    linked.skills.map((entry) => entry.skill.name).sort(),
    ["Python", "SQL"],
  );

  const replace = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ skillIds: [skillB.id] }),
    }),
  );
  assert.equal(replace.status, 200);
  assert.deepEqual((await replace.json()).project.skills.map((entry) => entry.skill.name), ["SQL"]);

  const skillFilter = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { skillId: skillB.id })));
  assert.equal((await skillFilter.json()).projects.length, 1);

  const removeSkill = await handleSkillsDelete(new Request(url("/api/skills", { id: skillB.id }), { method: "DELETE", headers: AUTH }));
  assert.equal(removeSkill.status, 200);
  const after = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { id: project.id })));
  const survivor = (await after.json()).projects[0];
  assert.equal(survivor.skills.length, 0, "join rows cascade away with the skill");
});

test("evidence CRUD supports project and skill links", async () => {
  const project = await createProject(testProject({ title: "Evidence Backed" }));
  const skill = await createSkill("model evaluation", "Python & Machine Learning");

  const created = await handleEvidencePost(
    new Request(url("/api/evidence"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: "Model evaluation notes", kind: "DOCUMENT", description: "Comparison of five model families.", projectId: project.id, skillId: skill.id }),
    }),
  );
  assert.equal(created.status, 201);
  const evidence = (await created.json()).evidence;
  assert.equal(evidence.projectId, project.id);
  assert.equal(evidence.skillId, skill.id);

  const relink = await handleEvidencePost(
    new Request(url("/api/evidence"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: "Case study", url: `/projects/${project.slug}`, projectId: project.id }),
    }),
  );
  assert.equal(relink.status, 201);

  const byProject = await handleEvidenceGet(new Request(url("/api/evidence", { projectId: project.id })));
  assert.equal((await byProject.json()).evidence.length, 2);

  const bySkill = await handleEvidenceGet(new Request(url("/api/evidence", { skillId: skill.id })));
  assert.equal((await bySkill.json()).evidence.length, 1);
});

test("project create auto-generates slug, href, number; duplicates dedupe", async () => {
  const first = await createProject(testProject());
  assert.equal(first.slug, "network-optimization-study");
  assert.equal(first.href, "/projects/network-optimization-study");
  assert.equal(first.number, "01");

  const second = await createProject(testProject());
  assert.equal(second.slug, "network-optimization-study-2");
  assert.equal(second.number, "02");

  const explicit = await createProject(testProject({ title: "Explicit Slug", slug: "custom-slug", number: "07" }));
  assert.equal(explicit.slug, "custom-slug");
  assert.equal(explicit.number, "07");
});

test("project PATCH updates fields and keeps the slug stable", async () => {
  const project = await createProject(testProject());
  const response = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ description: "Updated description.", focusAreas: ["Emissions Reduction"] }),
    }),
  );
  assert.equal(response.status, 200);
  const updated = (await response.json()).project;
  assert.equal(updated.description, "Updated description.");
  assert.deepEqual(updated.focusAreas, ["Emissions Reduction"]);
  assert.equal(updated.slug, project.slug);
  assert.equal(updated.href, `/projects/${project.slug}`);
});

test("unknown references return 422 field errors", async () => {
  const response = await handlePortfolioProjectsPost(
    new Request(url("/api/portfolio/projects"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(testProject({ experienceId: "does-not-exist" })),
    }),
  );
  assert.equal(response.status, 422);
  const body = await response.json();
  assert.ok(body.errors.experienceId);

  const skillLink = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects"), { method: "PATCH", headers: JSON_HEADERS, body: "{}" }),
  );
  assert.equal(skillLink.status, 400);

  const project = await createProject(testProject());
  const badSkills = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ skillIds: ["ghost-id"] }),
    }),
  );
  assert.equal(badSkills.status, 422);

  const badEvidence = await handleEvidencePost(
    new Request(url("/api/evidence"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: "Orphan", projectId: "ghost-id" }),
    }),
  );
  assert.equal(badEvidence.status, 422);
});

test("search: q filters across title, description, category, slug, focus areas", async () => {
  await createProject(testProject({ title: "Delivery Network Study" }));
  await createProject(testProject({ title: "Website Build", description: "A website project.", focusAreas: ["Design Iteration"] }));

  const hit = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { q: "delivery" })));
  assert.equal((await hit.json()).projects.length, 1);

  const focusArea = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { q: "logistics" })));
  assert.equal((await focusArea.json()).projects.length, 1);

  const none = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { q: "zebra" })));
  assert.equal((await none.json()).projects.length, 0);

  const all = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { q: "   " })));
  assert.equal((await all.json()).projects.length, 2);
});

test("validation and protocol errors: 400 malformed JSON, 422 field errors, 404 unknown ids", async () => {
  const malformed = await handleSkillsPost(
    new Request(url("/api/skills"), { method: "POST", headers: JSON_HEADERS, body: "{not json" }),
  );
  assert.equal(malformed.status, 400);

  const invalid = await handleSkillsPost(
    new Request(url("/api/skills"), { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ name: "", category: "" }) }),
  );
  assert.equal(invalid.status, 422);
  const invalidBody = await invalid.json();
  assert.ok(invalidBody.errors.name);
  assert.ok(invalidBody.errors.category);

  const badEvidenceUrl = await handleEvidencePost(
    new Request(url("/api/evidence"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: "Bad URL", url: "ftp://nope" }),
    }),
  );
  assert.equal(badEvidenceUrl.status, 422);

  const missingId = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects"), { method: "PATCH", headers: JSON_HEADERS, body: "{}" }),
  );
  assert.equal(missingId.status, 400);

  const unknownId = await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: "ghost" }), { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify({ title: "X" }) }),
  );
  assert.equal(unknownId.status, 404);

  const unknownDelete = await handlePortfolioProjectsDelete(new Request(url("/api/portfolio/projects", { id: "ghost" }), { method: "DELETE", headers: AUTH }));
  assert.equal(unknownDelete.status, 404);

  const arrayBody = await handleSkillsPost(
    new Request(url("/api/skills"), { method: "POST", headers: JSON_HEADERS, body: "[]" }),
  );
  assert.equal(arrayBody.status, 400);
});

test("relational include returns experience, skills, and evidence together", async () => {
  const experience = await createExperience("Website Assistant", "Yufing");
  const skill = await createSkill("requirements planning", "Research & Business Analysis");
  const project = await createProject(testProject({ title: "Full Relations" }));

  await handlePortfolioProjectsPatch(
    new Request(url("/api/portfolio/projects", { id: project.id }), {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ experienceId: experience.id, skillIds: [skill.id] }),
    }),
  );
  await handleEvidencePost(
    new Request(url("/api/evidence"), {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ title: "Planning doc", kind: "DOCUMENT", projectId: project.id, skillId: skill.id }),
    }),
  );

  const response = await handlePortfolioProjectsGet(new Request(url("/api/portfolio/projects", { q: "full relations" })));
  const found = (await response.json()).projects[0];
  assert.equal(found.experience.org, "Yufing");
  assert.equal(found.skills.length, 1);
  assert.equal(found.skills[0].skill.name, "requirements planning");
  assert.equal(found.evidence.length, 1);
  assert.equal(found.evidence[0].title, "Planning doc");
});

beforeEach(async () => {
  await db.$executeRawUnsafe('TRUNCATE "Evidence", "ProjectSkill", "Project", "Skill", "Experience" CASCADE');
});
