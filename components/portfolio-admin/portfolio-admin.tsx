"use client";

import { useCallback, useEffect, useState } from "react";

import { RacingStripes } from "@/components/racing-stripes";

import { ExperiencesTab } from "./experiences-tab";
import { EvidenceTab } from "./evidence-tab";
import { ProjectsTab } from "./projects-tab";
import { SkillsTab } from "./skills-tab";
import { buttonClasses, ghostButtonClasses, inputClasses, type Experience, type Evidence, type Project, type Skill } from "./shared";

type Tab = "projects" | "experiences" | "skills" | "evidence";

const TOKEN_KEY = "portfolio.admin.token";

export function PortfolioAdmin() {
  const [token, setToken] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("projects");
  const [experiences, setExperiences] = useState<Experience[] | null>(null);
  const [skills, setSkills] = useState<Skill[] | null>(null);
  const [evidence, setEvidence] = useState<Evidence[] | null>(null);
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const loadAll = useCallback(async () => {
    setListError(null);
    try {
      const [expRes, skillRes, evRes, projRes] = await Promise.all([
        fetch("/api/experiences", { cache: "no-store" }),
        fetch("/api/skills", { cache: "no-store" }),
        fetch("/api/evidence", { cache: "no-store" }),
        fetch("/api/portfolio/projects", { cache: "no-store" }),
      ]);
      if (!expRes.ok || !skillRes.ok || !evRes.ok || !projRes.ok) {
        throw new Error("bad status");
      }
      const expBody = await expRes.json();
      const skillBody = await skillRes.json();
      const evBody = await evRes.json();
      const projBody = await projRes.json();
      setExperiences(expBody.experiences);
      setSkills(skillBody.skills);
      setEvidence(evBody.evidence);
      setProjects(projBody.projects);
    } catch {
      setExperiences(null);
      setSkills(null);
      setEvidence(null);
      setProjects(null);
      setListError("Could not load portfolio data. Confirm the database is running (npm run db:up) and reload.");
    }
  }, []);

  useEffect(() => {
    (async () => {
      await loadAll();
      const stored = sessionStorage.getItem(TOKEN_KEY);
      if (stored) {
        setToken(stored);
      }
    })();
  }, [loadAll]);

  const apiFetch = useCallback(
    async (path: string, options: RequestInit = {}) => {
      const headers: Record<string, string> = { ...((options.headers as Record<string, string>) ?? {}) };
      if (token) {
        headers["x-admin-token"] = token;
      }
      const response = await fetch(path, { ...options, headers, cache: "no-store" });
      let body: Record<string, unknown> = {};
      try {
        body = await response.json();
      } catch {
        body = {};
      }
      if (response.status === 401 && token) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setTokenInput("");
        setTokenError("Your admin token was rejected. Enter it again.");
      }
      return { status: response.status, ok: response.ok, body };
    },
    [token],
  );

  const run = useCallback(
    async (action: () => Promise<{ ok: boolean; body: Record<string, unknown> }>, successMessage: string) => {
      setPending(true);
      setFormError(null);
      setNotice(null);
      try {
        const result = await action();
        if (result.ok) {
          setNotice(successMessage);
          await loadAll();
          return true;
        }
        const errors = result.body.errors as Record<string, string> | undefined;
        if (errors) {
          setFormError(Object.values(errors).join(" "));
        } else {
          setFormError((result.body.error as string) ?? "Something went wrong. Please try again.");
        }
        return false;
      } catch {
        setFormError("The request could not be completed. Check your connection and try again.");
        return false;
      } finally {
        setPending(false);
      }
    },
    [loadAll],
  );

  function submitToken(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tokenInput.trim()) {
      setTokenError("Enter the admin token (ADMIN_API_TOKEN).");
      return;
    }
    sessionStorage.setItem(TOKEN_KEY, tokenInput.trim());
    setToken(tokenInput.trim());
    setTokenError(null);
    setTokenInput("");
  }

  function lockAdmin() {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setTokenInput("");
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl bg-navy p-8">
        <RacingStripes dark className="mb-4" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Portfolio admin — PostgreSQL</h2>
            <p className="mt-1 text-sm text-white/70">
              Manage Experience, Project, Skill, and Evidence records and their relationships through Prisma.
            </p>
          </div>
          {token ? (
            <button type="button" onClick={lockAdmin} className={ghostButtonClasses}>
              Lock admin
            </button>
          ) : (
            <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/85">Read-only until you unlock</span>
          )}
        </div>
        {!token && (
          <form onSubmit={submitToken} className="mt-6 flex flex-wrap items-end gap-3">
            <div className="flex min-w-64 flex-1 flex-col gap-1.5">
              <label htmlFor="admin-token" className="text-sm font-semibold text-white">
                Admin token
              </label>
              <input
                id="admin-token"
                name="token"
                type="password"
                value={tokenInput}
                onChange={(event) => setTokenInput(event.target.value)}
                placeholder="ADMIN_API_TOKEN"
                className={inputClasses}
              />
              {tokenError && <p className="text-sm font-semibold text-racing-red">{tokenError}</p>}
            </div>
            <button type="submit" className={buttonClasses}>
              Unlock
            </button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["projects", "Projects"],
            ["experiences", "Experience"],
            ["skills", "Skills"],
            ["evidence", "Evidence"],
          ] as Array<[Tab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === key ? "bg-navy text-white" : "border border-navy/20 text-charcoal hover:border-racing-orange"
            }`}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => loadAll()} className="ml-auto text-sm font-semibold text-racing-red transition-colors hover:text-racing-orange">
          Refresh
        </button>
      </div>

      {listError && (
        <div role="alert" className="rounded-2xl border-l-4 border-racing-red bg-racing-red/5 p-6">
          <p className="text-sm font-medium text-charcoal">{listError}</p>
        </div>
      )}
      {notice && (
        <div className="rounded-2xl bg-navy p-6" role="status">
          <p className="text-sm font-medium text-white">{notice}</p>
        </div>
      )}
      {formError && (
        <div role="alert" className="rounded-2xl border-l-4 border-racing-red bg-racing-red/5 p-6">
          <p className="text-sm font-medium text-charcoal">{formError}</p>
        </div>
      )}

      {experiences === null || skills === null || evidence === null || projects === null ? (
        <p className="text-sm text-zinc-500">Loading portfolio data…</p>
      ) : (
        <>
          {tab === "projects" && <ProjectsTab projects={projects} experiences={experiences} skills={skills} apiFetch={apiFetch} run={run} pending={pending} />}
          {tab === "experiences" && <ExperiencesTab experiences={experiences} apiFetch={apiFetch} run={run} pending={pending} />}
          {tab === "skills" && <SkillsTab skills={skills} apiFetch={apiFetch} run={run} pending={pending} />}
          {tab === "evidence" && <EvidenceTab evidence={evidence} projects={projects} experiences={experiences} skills={skills} apiFetch={apiFetch} run={run} pending={pending} />}
        </>
      )}
    </div>
  );
}
