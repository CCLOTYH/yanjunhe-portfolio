"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { APPLICATION_STATUSES, getApplicationsServerSnapshot, getApplicationsSnapshot, subscribeToApplications } from "@/lib/job-tracker-storage";
import { DEADLINE_LABELS, summarizeMilestones } from "@/lib/milestone-preview";
import type { Milestone } from "./milestone-types";

export function ApplicationPipeline() {
  const { applications, healthy } = useSyncExternalStore(subscribeToApplications, getApplicationsSnapshot, getApplicationsServerSnapshot);
  const counts = APPLICATION_STATUSES.map((status) => applications.filter((entry) => entry.status === status).length);
  const max = Math.max(1, ...counts);
  return (
    <figure className="rounded-lg border border-white/15 bg-navy/50 p-5">
      <figcaption className="mb-5">
        <p className="font-mono text-sm font-semibold text-white">Application Pipeline</p>
        <p className="mt-1 text-xs text-white/70">This browser only · {healthy ? `${applications.length} records` : "Storage unavailable or incomplete"}</p>
      </figcaption>
      <ul className="space-y-4">
        {APPLICATION_STATUSES.map((status, i) => (
          <li key={status} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-2 text-sm text-white">
            <span>{status}</span>
            <span aria-hidden="true" className="h-3 overflow-hidden rounded-sm bg-white/10">
              <span className={`block h-full origin-left motion-safe:animate-[preview-bar-in_360ms_ease-out] ${status === "Offer" ? "bg-racing-orange" : status === "Rejected" ? "bg-slate-500" : "bg-slate-400"}`} style={{ width: `${counts[i] / max * 100}%` }} />
            </span>
            <span className="text-right font-mono tabular-nums">{counts[i]}</span>
          </li>
        ))}
      </ul>
      {healthy && !applications.length && <p className="mt-5 border-t border-white/15 pt-3 text-xs text-white/70">No applications saved in this browser yet.</p>}
    </figure>
  );
}

type MilestoneSummaryInput = Pick<Milestone, "status" | "priority" | "dueDate">;

export function MilestoneMonitor() {
  const [result, setResult] = useState<{ records: MilestoneSummaryInput[]; now: Date } | "unavailable" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/milestones", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Milestones unavailable");
        const records: Milestone[] = await response.json();
        if (!controller.signal.aborted) setResult({
          records: records.map(({ status, priority, dueDate }) => ({ status, priority, dueDate })),
          now: new Date(),
        });
      })
      .catch(() => { if (!controller.signal.aborted) setResult("unavailable"); });
    return () => controller.abort();
  }, []);

  const summary = result && result !== "unavailable" ? summarizeMilestones(result.records, result.now) : null;
  const priorities = ["High", "Medium", "Low"] as const;
  const max = summary ? Math.max(1, ...priorities.map((priority) => summary.priorities[priority])) : 1;
  return (
    <figure className="rounded-lg border border-white/15 bg-navy/50 px-5 py-3 text-white">
      <figcaption className="mb-3 text-xs text-white/70">Public demo data{summary ? ` · ${summary.total} active` : ""}</figcaption>
      {summary ? (
        <>
          <h3 className="font-mono text-xs font-semibold tracking-wide">PRIORITY DISTRIBUTION</h3>
          <ul className="mt-2 grid grid-cols-3 gap-3 text-center text-xs">
            {priorities.map((priority, i) => (
              <li key={priority}>
                <span className="font-mono text-sm tabular-nums">{summary.priorities[priority]}</span>
                <span aria-hidden="true" className="mx-auto my-1 flex h-9 w-8 items-end overflow-hidden rounded-sm bg-white/10">
                  <span className={`w-full origin-bottom motion-safe:animate-[preview-bar-up_360ms_ease-out] ${["bg-racing-orange", "bg-slate-400", "bg-slate-500"][i]}`} style={{ height: `${summary.priorities[priority] / max * 100}%` }} />
                </span>
                {priority}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-white/70">Critical priority: {summary.priorities.Critical}</p>
          <h3 className="mt-3 border-t border-white/15 pt-3 font-mono text-xs font-semibold tracking-wide">DEADLINE MONITOR</h3>
          <ul className="mt-1 divide-y divide-white/10 text-xs">
            {DEADLINE_LABELS.map((label, i) => (
              <li key={label} className="flex items-center justify-between gap-3 py-0.5">
                <span className="flex items-center gap-2"><span aria-hidden="true" className={`size-1.5 rounded-full ${i === 0 ? "bg-racing-red" : i < 3 ? "bg-racing-orange" : "bg-slate-500"}`} />{label}</span>
                <span className="font-mono text-sm tabular-nums">{summary.deadlines[i]}</span>
              </li>
            ))}
          </ul>
          {!summary.total && <p className="mt-2 text-xs text-white/70">No active milestones.</p>}
          <p className="mt-2 text-xs text-white/65">Pacific calendar days · completed milestones excluded</p>
        </>
      ) : <p className="py-8 text-sm text-white/75">{result === "unavailable" ? "Public demo milestones are unavailable." : "Loading public demo milestones…"}</p>}
    </figure>
  );
}
