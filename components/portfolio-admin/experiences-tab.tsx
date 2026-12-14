"use client";

import { useState } from "react";

import {
  buttonClasses,
  dangerButtonClasses,
  editButtonClasses,
  ghostButtonClasses,
  inputClasses,
  labelClasses,
  type Experience,
} from "./shared";

type ExperienceForm = { type: string; role: string; org: string; period: string; summary: string };

const emptyForm: ExperienceForm = { type: "WORK", role: "", org: "", period: "", summary: "" };

export function ExperiencesTab({
  experiences,
  apiFetch,
  run,
  pending,
}: {
  experiences: Experience[];
  apiFetch: (path: string, options?: RequestInit) => Promise<{ status: number; ok: boolean; body: Record<string, unknown> }>;
  run: (action: () => Promise<{ ok: boolean; body: Record<string, unknown> }>, successMessage: string) => Promise<boolean>;
  pending: boolean;
}) {
  const [form, setForm] = useState<ExperienceForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ExperienceForm>(emptyForm);

  function startEdit(item: Experience) {
    setEditingId(item.id);
    setEditForm({ type: item.type, role: item.role, org: item.org, period: item.period, summary: item.summary ?? "" });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Create experience</h3>
        <form
          className="mt-6 grid gap-5 lg:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              () =>
                apiFetch("/api/experiences", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(form),
                }),
              "Experience created.",
            ).then((done) => {
              if (done) setForm(emptyForm);
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-type" className={labelClasses}>
              Type
            </label>
            <select id="exp-type" value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))} className={inputClasses}>
              <option value="WORK">Work</option>
              <option value="EDUCATION">Education</option>
              <option value="EXHIBITION">Exhibition</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-role" className={labelClasses}>
              Role / degree
            </label>
            <input id="exp-role" type="text" required value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-org" className={labelClasses}>
              Organization / school
            </label>
            <input id="exp-org" type="text" required value={form.org} onChange={(event) => setForm((prev) => ({ ...prev, org: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="exp-period" className={labelClasses}>
              Period
            </label>
            <input id="exp-period" type="text" required placeholder="January 2026 – June 2026" value={form.period} onChange={(event) => setForm((prev) => ({ ...prev, period: event.target.value }))} className={inputClasses} />
          </div>
          <div className="flex flex-col gap-1.5 lg:col-span-2">
            <label htmlFor="exp-summary" className={labelClasses}>
              Summary
            </label>
            <textarea id="exp-summary" rows={2} value={form.summary} onChange={(event) => setForm((prev) => ({ ...prev, summary: event.target.value }))} className={inputClasses} />
          </div>
          <div>
            <button type="submit" disabled={pending} className={buttonClasses}>
              {pending ? "Creating" : "Create experience"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-8">
        <h3 className="text-sm font-bold uppercase tracking-widest text-navy">Existing experience</h3>
        {experiences.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">No experience records yet — create the first one above.</p>
        ) : (
          <ul className="mt-6 flex flex-col divide-y divide-navy/10">
            {experiences.map((item) => (
              <li key={item.id} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-charcoal">{item.role}</h4>
                    <p className="text-sm font-bold text-navy">{item.org}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-navy/5 px-3 py-1 text-xs text-navy">
                      {item.type.toLowerCase()} · {item.projectCount} linked project{item.projectCount === 1 ? "" : "s"}
                    </span>
                    <button type="button" onClick={() => startEdit(item)} disabled={pending} className={editButtonClasses}>
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        void run(
                          () => apiFetch(`/api/experiences?id=${encodeURIComponent(item.id)}`, { method: "DELETE" }),
                          "Experience deleted. Linked projects remain, now unlinked.",
                        );
                      }}
                      className={dangerButtonClasses}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-zinc-500">{item.period}</p>
                {item.summary && <p className="mt-2 text-sm leading-6 text-zinc-700">{item.summary}</p>}
                {editingId === item.id && (
                  <form
                    className="mt-4 grid gap-4 rounded-xl bg-zinc-50 p-6 lg:grid-cols-2"
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      void run(
                        () =>
                          apiFetch(`/api/experiences?id=${encodeURIComponent(item.id)}`, {
                            method: "PATCH",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify(editForm),
                          }),
                        "Experience updated.",
                      ).then((done) => {
                        if (done) setEditingId(null);
                      });
                    }}
                  >
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-exp-role" className={labelClasses}>
                        Role / degree
                      </label>
                      <input id="edit-exp-role" type="text" required value={editForm.role} onChange={(event) => setEditForm((prev) => ({ ...prev, role: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-exp-org" className={labelClasses}>
                        Organization / school
                      </label>
                      <input id="edit-exp-org" type="text" required value={editForm.org} onChange={(event) => setEditForm((prev) => ({ ...prev, org: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-exp-period" className={labelClasses}>
                        Period
                      </label>
                      <input id="edit-exp-period" type="text" required value={editForm.period} onChange={(event) => setEditForm((prev) => ({ ...prev, period: event.target.value }))} className={inputClasses} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-exp-type" className={labelClasses}>
                        Type
                      </label>
                      <select id="edit-exp-type" value={editForm.type} onChange={(event) => setEditForm((prev) => ({ ...prev, type: event.target.value }))} className={inputClasses}>
                        <option value="WORK">Work</option>
                        <option value="EDUCATION">Education</option>
                        <option value="EXHIBITION">Exhibition</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5 lg:col-span-2">
                      <label htmlFor="edit-exp-summary" className={labelClasses}>
                        Summary
                      </label>
                      <textarea id="edit-exp-summary" rows={2} value={editForm.summary} onChange={(event) => setEditForm((prev) => ({ ...prev, summary: event.target.value }))} className={inputClasses} />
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
    </div>
  );
}
