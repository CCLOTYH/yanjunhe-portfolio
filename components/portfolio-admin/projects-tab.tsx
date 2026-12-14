"use client";

import { useState } from "react";

import {
  buttonClasses,
  dangerButtonClasses,
  editButtonClasses,
  ghostButtonClasses,
  inputClasses,
  labelClasses,
  linesToList,
  listToLines,
  type Experience,
  type Project,
  type Skill,
} from "./shared";

type ProjectForm = {
  title: string;
  category: string;
  description: string;
  focusAreas: string;
  background: string;
  objectives: string;
  approach: string;
  experienceId: string;
  skillIds: string[];
};

const emptyForm: ProjectForm = { title: "", category: "", description: "", focusAreas: "", background: "", objectives: "", approach: "", experienceId: "", skillIds: [] };

function csvToList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function ProjectsTab({
  projects,
  experiences,
  skills,
  apiFetch,
  run,
  pending,
}: {
  projects: Project[];
  experiences: Experience[];
  skills: Skill[];
  apiFetch: (path: string, options?: RequestInit) => Promise<{ status: number; ok: boolean; body: Record<string, unknown> }>;
  run: (action: () => Promise<{ ok: boolean; body: Record<string, unknown> }>, successMessage: string) => Promise<boolean>;
  pending: boolean;
}) {
  const [form, setForm] = useState<ProjectForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ProjectForm>(emptyForm);

  function startEdit(item: Project) {
    setEditingId(item.id);
    setEditForm({
      title: item.title,
      category: item.category,
      description: item.description,
      focusAreas: item.focusAreas.join(", "),
      background: item.background ?? "",
      objectives: listToLines(item.objectives),
      approach: listToLines(item.approach),
      experienceId: item.experienceId ?? "",
      skillIds: item.skills.map((link) => link.skill.id),
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Create project</h3>
        <p className="mt-2 text-sm text-zinc-500">Slug and display number are generated automatically; the slug can be set explicitly if needed.</p>
        <form
          className="mt-6 grid gap-5 lg:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                apiFetch("/api/portfolio/projects", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    title: form.title,
                    category: form.category,
                    description: form.description,
                    focusAreas: csvToList(form.focusAreas),
                    background: form.background,
                    objectives: linesToList(form.objectives),
                    approach: linesToList(form.approach),
                  }),
                }),
              "Project created with an auto-generated slug.",
            ).then((done) => {
              if (done) setForm(emptyForm);
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-title" className={labelClasses}>
              Title
            </label>
            <input id="project-title" type="text" required value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-category" className={labelClasses}>
              Category
            </label>
            <input id="project-category" type="text" required value={form.category} onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label htmlFor="project-description" className={labelClasses}>
              Description
            </label>
            <textarea id="project-description" rows={3} required value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-focus" className={labelClasses}>
              Focus areas (comma separated)
            </label>
            <input id="project-focus" type="text" value={form.focusAreas} onChange={(event) => setForm((prev) => ({ ...prev, focusAreas: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-background" className={labelClasses}>
              Background
            </label>
            <textarea id="project-background" rows={2} value={form.background} onChange={(event) => setForm((prev) => ({ ...prev, background: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-objectives" className={labelClasses}>
              Objectives (one per line)
            </label>
            <textarea id="project-objectives" rows={3} value={form.objectives} onChange={(event) => setForm((prev) => ({ ...prev, objectives: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-approach" className={labelClasses}>
              Approach (one per line)
            </label>
            <textarea id="project-approach" rows={3} value={form.approach} onChange={(event) => setForm((prev) => ({ ...prev, approach: event.target.value }))} className={inputClasses} />
          </div>
          <div className="lg:col-span-2">
            <button type="submit" disabled={pending} className={buttonClasses}>
              {pending ? "Creating" : "Create project"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Existing projects</h3>
        {projects.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No projects in the database yet — create the first one above or run the seed script.</p>
        ) : (
          <ul className="mt-6 flex flex-col gap-6">
            {projects.map((project) => (
              <li key={project.id} className="rounded-2xl border border-navy/10 p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-charcoal">
                    <span className="font-mono text-racing-red">{project.number}</span> {project.title}
                  </h4>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => startEdit(project)} disabled={pending} className={editButtonClasses}>
                      Edit &amp; link
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        void run(
                          () => apiFetch(`/api/portfolio/projects?id=${encodeURIComponent(project.id)}`, { method: "DELETE" }),
                          `Deleted project ${project.slug}. Its evidence is kept, unlinked.`,
                        );
                      }}
                      className={dangerButtonClasses}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-1 font-mono text-xs text-racing-red">{project.href}</p>
                <p className="mt-2 text-sm leading-6 text-zinc-700">{project.description}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-navy/5 px-3 py-1 text-navy">
                    Experience: {project.experience ? `${project.experience.org} — ${project.experience.role}` : "not linked"}
                  </span>
                  <span className="rounded-full bg-navy/5 px-3 py-1 text-navy">Skills: {project.skills.length}</span>
                  <span className="rounded-full bg-navy/5 px-3 py-1 text-navy">Evidence: {project.evidence.length}</span>
                </div>
                {editingId === project.id && (
                  <form
                    className="mt-6 grid gap-5 rounded-xl bg-zinc-50 p-6 lg:grid-cols-2"
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      void run(
                        () =>
                          apiFetch(`/api/portfolio/projects?id=${encodeURIComponent(project.id)}`, {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({
                              title: editForm.title,
                              category: editForm.category,
                              description: editForm.description,
                              focusAreas: csvToList(editForm.focusAreas),
                              background: editForm.background,
                              objectives: linesToList(editForm.objectives),
                              approach: linesToList(editForm.approach),
                              experienceId: editForm.experienceId || null,
                              skillIds: editForm.skillIds,
                            }),
                          }),
                        "Project updated. Slug and existing links are unchanged.",
                      ).then((done) => {
                        if (done) setEditingId(null);
                      });
                    }}
                  >
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-title" className={labelClasses}>
                        Title
                      </label>
                      <input id="edit-project-title" type="text" required value={editForm.title} onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-category" className={labelClasses}>
                        Category
                      </label>
                      <input id="edit-project-category" type="text" required value={editForm.category} onChange={(event) => setEditForm((prev) => ({ ...prev, category: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5 lg:col-span-2">
                      <label htmlFor="edit-project-description" className={labelClasses}>
                        Description
                      </label>
                      <textarea id="edit-project-description" rows={3} required value={editForm.description} onChange={(event) => setEditForm((prev) => ({ ...prev, description: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-focus" className={labelClasses}>
                        Focus areas (comma separated)
                      </label>
                      <input id="edit-project-focus" type="text" value={editForm.focusAreas} onChange={(event) => setEditForm((prev) => ({ ...prev, focusAreas: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-experience" className={labelClasses}>
                        Linked experience
                      </label>
                      <select id="edit-project-experience" value={editForm.experienceId} onChange={(event) => setEditForm((prev) => ({ ...prev, experienceId: event.target.value }))} className={inputClasses}>
                        <option value="">— not linked —</option>
                        {experiences.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.org} — {item.role}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-background" className={labelClasses}>
                        Background
                      </label>
                      <textarea id="edit-project-background" rows={2} value={editForm.background} onChange={(event) => setEditForm((prev) => ({ ...prev, background: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-objectives" className={labelClasses}>
                        Objectives (one per line)
                      </label>
                      <textarea id="edit-project-objectives" rows={3} value={editForm.objectives} onChange={(event) => setEditForm((prev) => ({ ...prev, objectives: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-project-approach" className={labelClasses}>
                        Approach (one per line)
                      </label>
                      <textarea id="edit-project-approach" rows={3} value={editForm.approach} onChange={(event) => setEditForm((prev) => ({ ...prev, approach: event.target.value }))} className={inputClasses} />
                    </div>
                    <fieldset className="lg:col-span-2">
                      <legend className={labelClasses}>Skills demonstrated (replaces current links)</legend>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {skills.map((skill) => {
                          const checked = editForm.skillIds.includes(skill.id);
                          return (
                            <label
                              key={skill.id}
                              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                checked ? "border-racing-orange bg-racing-orange/10 text-charcoal" : "border-navy/15 text-zinc-600 hover:border-racing-orange"
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                onChange={() =>
                                  setEditForm((prev) => ({
                                    ...prev,
                                    skillIds: checked ? prev.skillIds.filter((id) => id !== skill.id) : [...prev.skillIds, skill.id],
                                  }))
                                }
                              />
                              {skill.name}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                    <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
                      <button type="submit" disabled={pending} className={buttonClasses}>
                        {pending ? "Saving" : "Save changes"}
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} disabled={pending} className={ghostButtonClasses}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
