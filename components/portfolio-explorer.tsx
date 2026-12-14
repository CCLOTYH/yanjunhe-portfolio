"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Evidence, Experience, Skill } from "./portfolio-admin/shared";

type Project = {
  id: string;
  slug: string;
  number: string;
  category: string;
  title: string;
  description: string;
  focusAreas: string[];
  href: string;
  experienceId: string | null;
  experience: Experience | null;
  skills: Array<{ id: string; note: string | null; skill: Skill }>;
  evidence: Evidence[];
};

export function PortfolioExplorer() {
  const [query, setQuery] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (q: string, skillId: string, isInitial: boolean) => {
    const id = ++requestId.current;
    if (isInitial) {
      setLoading(true);
    } else {
      setSearching(true);
    }
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (skillId) params.set("skillId", skillId);
      const [projectsRes, skillsRes] = await Promise.all([
        fetch(`/api/portfolio/projects?${params.toString()}`, { cache: "no-store" }),
        isInitial ? fetch("/api/skills", { cache: "no-store" }) : Promise.resolve(null),
      ]);
      if (!projectsRes.ok) {
        throw new Error(`status ${projectsRes.status}`);
      }
      const body = await projectsRes.json();
      if (id === requestId.current) {
        setProjects(body.projects);
        if (skillsRes && skillsRes.ok) {
          const skillsBody = await skillsRes.json();
          setSkills(skillsBody.skills);
        }
      }
    } catch {
      if (id === requestId.current) {
        setProjects(null);
        setError("Could not load the portfolio. Confirm the database is running and try again.");
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setSearching(false);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load("", "", true);
    })();
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => {
      (async () => {
        await load(query, skillFilter, false);
      })();
    }, 250);
    return () => clearTimeout(timer);
  }, [query, skillFilter, load]);

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl border border-navy/10 bg-white p-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="explorer-search" className="text-sm font-semibold text-charcoal">
              Search projects
            </label>
            <input
              id="explorer-search"
              type="search"
              placeholder="Try “delivery”, “website”, or “logistics”…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-lg border border-navy/20 bg-white px-4 py-2.5 text-charcoal placeholder:text-zinc-400 focus:border-racing-orange focus:outline-none focus:ring-2 focus:ring-racing-orange/30"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="explorer-skill" className="text-sm font-semibold text-charcoal">
              Filter by skill
            </label>
            <select
              id="explorer-skill"
              value={skillFilter}
              onChange={(event) => setSkillFilter(event.target.value)}
              className="w-full rounded-lg border border-navy/20 bg-white px-4 py-2.5 text-charcoal focus:border-racing-orange focus:outline-none focus:ring-2 focus:ring-racing-orange/30"
            >
              <option value="">All skills</option>
              {[...new Set(skills.map((skill) => skill.category))].map((category) => (
                <optgroup key={category} label={category}>
                  {skills
                    .filter((skill) => skill.category === category && skill.projectCount > 0)
                    .map((skill) => (
                      <option key={skill.id} value={skill.id}>
                        {skill.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
        <p aria-live="polite" className="mt-4 text-xs text-zinc-500">
          {loading
            ? "Loading projects…"
            : searching
              ? "Searching…"
              : projects === null
                ? ""
                : `${projects.length} project${projects.length === 1 ? "" : "s"} found${query.trim() || skillFilter ? " for your filters" : ""}.`}
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border-l-4 border-racing-red bg-racing-red/5 p-6">
          <p className="text-sm font-medium text-charcoal">{error}</p>
        </div>
      )}

      {!loading && !error && projects !== null && projects.length === 0 && (
        <div className="rounded-2xl border border-dashed border-navy/20 p-10 text-center">
          <p className="font-semibold text-charcoal">No projects match your search.</p>
          <p className="mt-1 text-sm text-zinc-500">Try a different keyword or clear the skill filter.</p>
        </div>
      )}

      {projects !== null && projects.length > 0 && (
        <ul className="flex flex-col gap-8">
          {projects.map((project) => (
            <li key={project.id} className="rounded-2xl border border-navy/10 bg-white p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-charcoal">
                  <span className="font-mono text-racing-red">{project.number}</span> {project.title}
                </h2>
                <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-medium text-navy">{project.category}</span>
              </div>
              <p className="mt-3 leading-7 text-zinc-700">{project.description}</p>

              <div className="mt-5 grid gap-5 lg:grid-cols-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-navy">Experience behind it</h3>
                  {project.experience ? (
                    <div className="mt-2 rounded-xl bg-zinc-50 p-4">
                      <p className="text-sm font-semibold text-charcoal">{project.experience.role}</p>
                      <p className="text-xs font-bold text-navy">{project.experience.org}</p>
                      <p className="mt-1 text-xs text-zinc-500">{project.experience.period}</p>
                      {project.experience.summary && <p className="mt-2 text-xs leading-5 text-zinc-600">{project.experience.summary}</p>}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-zinc-500">Not linked to a specific experience.</p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-navy">Skills demonstrated</h3>
                  {project.skills.length === 0 ? (
                    <p className="mt-2 text-sm text-zinc-500">No skills linked yet.</p>
                  ) : (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {project.skills.map((link) => (
                        <li key={link.skill.id} className="rounded-full border border-navy/15 px-3 py-1 text-xs text-charcoal">
                          {link.skill.name}
                        </li>
                      ))}
                    </ul>
                  )}
                  {project.focusAreas.length > 0 && (
                    <p className="mt-3 text-xs text-zinc-500">Focus: {project.focusAreas.join(" · ")}</p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-navy">Supporting evidence</h3>
                  {project.evidence.length === 0 ? (
                    <p className="mt-2 text-sm text-zinc-500">No evidence attached yet.</p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-2">
                      {project.evidence.map((item) => (
                        <li key={item.id} className="rounded-xl bg-zinc-50 p-3">
                          <p className="text-sm font-medium text-charcoal">{item.title}</p>
                          {item.url &&
                            (item.url.startsWith("/") ? (
                              <Link href={item.url} className="text-xs font-semibold text-racing-red hover:text-racing-orange">
                                View case study →
                              </Link>
                            ) : (
                              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-racing-red hover:text-racing-orange">
                                Open external link ↗
                              </a>
                            ))}
                          {item.skill && <p className="mt-1 text-xs text-zinc-500">Supports skill: {item.skill.name}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <Link
                href={project.href}
                className="mt-6 inline-flex h-10 w-fit items-center rounded-full border border-navy/20 px-5 text-sm font-semibold text-charcoal transition-colors hover:border-racing-orange"
              >
                Open full case study
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
