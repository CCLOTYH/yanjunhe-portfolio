"use client";

import { useState } from "react";

import {
  buttonClasses,
  dangerButtonClasses,
  editButtonClasses,
  ghostButtonClasses,
  inputClasses,
  labelClasses,
  type Skill,
} from "./shared";

export function SkillsTab({
  skills,
  apiFetch,
  run,
  pending,
}: {
  skills: Skill[];
  apiFetch: (path: string, options?: RequestInit) => Promise<{ status: number; ok: boolean; body: Record<string, unknown> }>;
  run: (action: () => Promise<{ ok: boolean; body: Record<string, unknown> }>, successMessage: string) => Promise<boolean>;
  pending: boolean;
}) {
  const [form, setForm] = useState({ name: "", category: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", category: "" });

  const categories = [...new Set(skills.map((skill) => skill.category))];

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Create skill</h3>
        <form
          className="mt-6 grid gap-5 lg:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                apiFetch("/api/skills", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(form),
                }),
              "Skill created.",
            ).then((done) => {
              if (done) setForm({ name: "", category: "" });
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="skill-name" className={labelClasses}>
              Name
            </label>
            <input id="skill-name" type="text" required value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="skill-category" className={labelClasses}>
              Category
            </label>
            <input id="skill-category" type="text" required list="skill-category-options" value={form.category} onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))} className={inputClasses} />
            <datalist id="skill-category-options">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </div>
          <div>
            <button type="submit" disabled={pending} className={buttonClasses}>
              {pending ? "Creating" : "Create skill"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Existing skills</h3>
        {skills.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No skills yet — create the first one above.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {categories.map((category) => (
              <div key={category}>
                <h4 className="text-xs font-bold uppercase tracking-widest text-navy">{category}</h4>
                <ul className="mt-3 flex flex-col divide-y divide-navy/10">
                  {skills
                    .filter((skill) => skill.category === category)
                    .map((skill) => (
                      <li key={skill.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div>
                          <p className="font-semibold text-charcoal">{skill.name}</p>
                          <p className="text-xs text-zinc-500">
                            {skill.projectCount} project{skill.projectCount === 1 ? "" : "s"} · {skill.evidenceCount} evidence
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(skill.id);
                              setEditForm({ name: skill.name, category: skill.category });
                            }}
                            disabled={pending}
                            className={editButtonClasses}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => {
                              void run(
                                () => apiFetch(`/api/skills?id=${encodeURIComponent(skill.id)}`, { method: "DELETE" }),
                                `Skill deleted. Its project links and evidence were removed.`,
                              );
                            }}
                            className={dangerButtonClasses}
                          >
                            Delete
                          </button>
                        </div>
                        {editingId === skill.id && (
                          <form
                            className="mt-3 w-full grid gap-4 rounded-xl bg-zinc-50 p-4 sm:grid-cols-2"
                            noValidate
                            onSubmit={(event) => {
                              event.preventDefault();
                              void run(
                                () =>
                                  apiFetch(`/api/skills?id=${encodeURIComponent(skill.id)}`, {
                                    method: "PATCH",
                                    headers: { "content-type": "application/json" },
                                    body: JSON.stringify(editForm),
                                  }),
                                "Skill updated.",
                              ).then((done) => {
                                if (done) setEditingId(null);
                              });
                            }}
                          >
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor={`edit-skill-name-${skill.id}`} className={labelClasses}>
                                Name
                              </label>
                              <input id={`edit-skill-name-${skill.id}`} type="text" required value={editForm.name} onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))} className={inputClasses} />
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <label htmlFor={`edit-skill-category-${skill.id}`} className={labelClasses}>
                                Category
                              </label>
                              <input id={`edit-skill-category-${skill.id}`} type="text" required value={editForm.category} onChange={(event) => setEditForm((prev) => ({ ...prev, category: event.target.value }))} className={inputClasses} />
                            </div>
                            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                              <button type="submit" disabled={pending} className={buttonClasses}>
                                {pending ? "Saving" : "Save"}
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
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
