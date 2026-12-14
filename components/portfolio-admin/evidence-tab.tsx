"use client";

import { useState } from "react";

import {
  buttonClasses,
  dangerButtonClasses,
  editButtonClasses,
  ghostButtonClasses,
  inputClasses,
  labelClasses,
  type Evidence,
  type Experience,
  type Skill,
} from "./shared";

type EvidenceForm = { title: string; kind: string; url: string; description: string; projectId: string; skillId: string };

const emptyForm: EvidenceForm = { title: "", kind: "LINK", url: "", description: "", projectId: "", skillId: "" };

function toPayload(form: EvidenceForm) {
  return {
    title: form.title,
    kind: form.kind,
    url: form.url.trim() || null,
    description: form.description.trim() || null,
    projectId: form.projectId || null,
    skillId: form.skillId || null,
  };
}

export function EvidenceTab({
  evidence,
  projects,
  experiences,
  skills,
  apiFetch,
  run,
  pending,
}: {
  evidence: Evidence[];
  projects: Array<{ id: string; number: string; title: string }>;
  experiences: Experience[];
  skills: Skill[];
  apiFetch: (path: string, options?: RequestInit) => Promise<{ status: number; ok: boolean; body: Record<string, unknown> }>;
  run: (action: () => Promise<{ ok: boolean; body: Record<string, unknown> }>, successMessage: string) => Promise<boolean>;
  pending: boolean;
}) {
  const [form, setForm] = useState<EvidenceForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EvidenceForm>(emptyForm);

  function startEdit(item: Evidence) {
    setEditingId(item.id);
    setEditForm({
      title: item.title,
      kind: item.kind,
      url: item.url ?? "",
      description: item.description ?? "",
      projectId: item.projectId ?? "",
      skillId: item.skillId ?? "",
    });
  }

  const projectLabel = (id: string) => {
    const project = projects.find((item) => item.id === id);
    return project ? `${project.number} ${project.title}` : "unknown project";
  };

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Create evidence</h3>
        <p className="mt-2 text-sm text-zinc-500">Link it to a project, a skill, or both — evidence can support either.</p>
        <form
          className="mt-6 grid gap-5 lg:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                apiFetch("/api/evidence", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(toPayload(form)),
                }),
              "Evidence created.",
            ).then((done) => {
              if (done) setForm(emptyForm);
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence-title" className={labelClasses}>
              Title
            </label>
            <input id="evidence-title" type="text" required value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence-kind" className={labelClasses}>
              Kind
            </label>
            <select id="evidence-kind" value={form.kind} onChange={(event) => setForm((prev) => ({ ...prev, kind: event.target.value }))} className={inputClasses}>
              <option value="LINK">Link</option>
              <option value="DOCUMENT">Document</option>
              <option value="IMAGE">Image</option>
              <option value="REPOSITORY">Repository</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label htmlFor="evidence-url" className={labelClasses}>
              URL (site path like /projects/example, or full https:// link)
            </label>
            <input id="evidence-url" type="text" value={form.url} onChange={(event) => setForm((prev) => ({ ...prev, url: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence-project" className={labelClasses}>
              Linked project
            </label>
            <select id="evidence-project" value={form.projectId} onChange={(event) => setForm((prev) => ({ ...prev, projectId: event.target.value }))} className={inputClasses}>
              <option value="">— none —</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.number} {project.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="evidence-skill" className={labelClasses}>
              Linked skill
            </label>
            <select id="evidence-skill" value={form.skillId} onChange={(event) => setForm((prev) => ({ ...prev, skillId: event.target.value }))} className={inputClasses}>
              <option value="">— none —</option>
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name} ({skill.category})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label htmlFor="evidence-description" className={labelClasses}>
              Description
            </label>
            <textarea id="evidence-description" rows={2} value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} className={inputClasses} />
          </div>
          <div>
            <button type="submit" disabled={pending} className={buttonClasses}>
              {pending ? "Creating" : "Create evidence"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Existing evidence</h3>
        {evidence.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No evidence yet — create the first one above.</p>
        ) : (
          <ul className="mt-6 flex flex-col divide-y divide-navy/10">
            {evidence.map((item) => (
              <li key={item.id} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-charcoal">{item.title}</h4>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {item.kind.toLowerCase()}
                      {item.projectId ? ` · project: ${projectLabel(item.projectId)}` : ""}
                      {item.skill ? ` · skill: ${item.skill.name}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => startEdit(item)} disabled={pending} className={editButtonClasses}>
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        void run(() => apiFetch(`/api/evidence?id=${encodeURIComponent(item.id)}`, { method: "DELETE" }), "Evidence deleted.");
                      }}
                      className={dangerButtonClasses}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {item.url && (
                  <p className="mt-1 font-mono text-xs text-racing-red">
                    {item.url.startsWith("/") ? "site:" : "external:"} {item.url}
                  </p>
                )}
                {item.description && <p className="mt-2 text-sm leading-6 text-zinc-700">{item.description}</p>}
                {editingId === item.id && (
                  <form
                    className="mt-4 grid gap-4 rounded-xl bg-zinc-50 p-6 lg:grid-cols-2"
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      void run(
                        () =>
                          apiFetch(`/api/evidence?id=${encodeURIComponent(item.id)}`, {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify(toPayload(editForm)),
                          }),
                        "Evidence updated.",
                      ).then((done) => {
                        if (done) setEditingId(null);
                      });
                    }}
                  >
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-evidence-title" className={labelClasses}>
                        Title
                      </label>
                      <input id="edit-evidence-title" type="text" required value={editForm.title} onChange={(event) => setEditForm((prev) => ({ ...prev, title: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-evidence-kind" className={labelClasses}>
                        Kind
                      </label>
                      <select id="edit-evidence-kind" value={editForm.kind} onChange={(event) => setEditForm((prev) => ({ ...prev, kind: event.target.value }))} className={inputClasses}>
                        <option value="LINK">Link</option>
                        <option value="DOCUMENT">Document</option>
                        <option value="IMAGE">Image</option>
                        <option value="REPOSITORY">Repository</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-evidence-url" className={labelClasses}>
                        URL
                      </label>
                      <input id="edit-evidence-url" type="text" value={editForm.url} onChange={(event) => setEditForm((prev) => ({ ...prev, url: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-evidence-project" className={labelClasses}>
                        Linked project
                      </label>
                      <select id="edit-evidence-project" value={editForm.projectId} onChange={(event) => setEditForm((prev) => ({ ...prev, projectId: event.target.value }))} className={inputClasses}>
                        <option value="">— none —</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.number} {project.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-evidence-skill" className={labelClasses}>
                        Linked skill
                      </label>
                      <select id="edit-evidence-skill" value={editForm.skillId} onChange={(event) => setEditForm((prev) => ({ ...prev, skillId: event.target.value }))} className={inputClasses}>
                        <option value="">— none —</option>
                        {skills.map((skill) => (
                          <option key={skill.id} value={skill.id}>
                            {skill.name} ({skill.category})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5 lg:col-span-2">
                      <label htmlFor="edit-evidence-description" className={labelClasses}>
                        Description
                      </label>
                      <textarea id="edit-evidence-description" rows={2} value={editForm.description} onChange={(event) => setEditForm((prev) => ({ ...prev, description: event.target.value }))} className={inputClasses} />
                    </div>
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
      <p className="text-xs text-zinc-500">Evidence currently links {evidence.filter((item) => item.projectId).length} project reference(s) and {evidence.filter((item) => item.skillId).length} skill reference(s) across {projects.length} project(s) and {experiences.length} experience record(s) in the database.</p>
    </div>
  );
}
