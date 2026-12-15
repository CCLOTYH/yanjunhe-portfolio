"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { MenuPreviewPanel, type MenuPreviewContent } from "@/components/menu-preview-panel";
import type { RadarDimension } from "@/components/capability-radar";

type MenuLink = {
  number: string;
  label: string;
  href: string;
  description: string;
  visualization?: MenuPreviewContent["visualization"];
  profile?: keyof typeof RADAR_PROFILES;
};

type MenuSection = {
  eyebrow: string;
  links: MenuLink[];
};

const SECTIONS: MenuSection[] = [
  {
    eyebrow: "Portfolio",
    links: [
      { number: "01", label: "Home", href: "/", description: "Landing page: hero, toolbox, and featured work from the portfolio.", profile: "about" },
      { number: "02", label: "About me", href: "/about-me", description: "Education, professional experience, exhibitions, skills, and languages.", profile: "about" },
      { number: "03", label: "Contact", href: "/contact-me-server-form", description: "Get in touch through the server-action contact form.", visualization: "connection" },
      { number: "04", label: "Contact (API)", href: "/contact-me", description: "The same contact form, submitted through the REST API.", visualization: "request" },
    ],
  },
  {
    eyebrow: "Projects",
    links: [
      { number: "05", label: "Projects", href: "/projects", description: "All portfolio projects with their full case studies.", profile: "projects" },
      { number: "06", label: "Portfolio Explorer", href: "/explorer", description: "Search projects and explore related experience, skills, and evidence.", profile: "projects" },
      { number: "07", label: "Blogs", href: "/blogs", description: "Published writing, served from the blog API.", visualization: "editorial" },
    ],
  },
  {
    eyebrow: "Tools",
    links: [
      { number: "08", label: "Job Tracker", href: "/job-tracker", description: "Track job applications locally in the browser.", visualization: "pipeline" },
      { number: "09", label: "Milestones", href: "/milestones", description: "Plan and manage project milestones through the REST API.", visualization: "milestones" },
    ],
  },
  {
    eyebrow: "Management",
    links: [
      { number: "10", label: "Portfolio admin", href: "/admin/portfolio", description: "Manage Experience, Project, Skill, and Evidence in PostgreSQL (token required).", visualization: "management" },
      { number: "11", label: "Projects admin", href: "/admin/projects", description: "Create, edit, and delete portfolio projects.", visualization: "management" },
      { number: "12", label: "Blogs admin", href: "/admin/blogs", description: "Publish, edit, and delete blog posts.", visualization: "management" },
      { number: "13", label: "Contacts admin", href: "/admin/contacts", description: "Review, edit, and remove contact submissions.", visualization: "management" },
    ],
  },
];

const RADAR_PROFILES = {
  about: [
    { label: "Education", value: 90 },
    { label: "Analytics", value: 86 },
    { label: "Engineering", value: 78 },
    { label: "Design", value: 72 },
    { label: "Communication", value: 88 },
    { label: "Leadership", value: 74 },
  ],
  projects: [
    { label: "Backend", value: 82 },
    { label: "Frontend", value: 86 },
    { label: "Databases", value: 84 },
    { label: "Data models", value: 88 },
    { label: "Automation", value: 76 },
    { label: "Testing", value: 80 },
  ],
} satisfies Record<string, RadarDimension[]>;

function previewFor(link: MenuLink | null): MenuPreviewContent | null {
  if (!link) return null;
  const eyebrow = SECTIONS.find((section) => section.links.includes(link))?.eyebrow ?? "Portfolio";
  return {
    eyebrow,
    title: link.label,
    description: link.description,
    href: link.href,
    visualization: link.visualization,
    profile: link.profile ? RADAR_PROFILES[link.profile] : undefined,
  };
}

export function SiteMenu() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<MenuLink | null>(null);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    if (open) {
      setOpen(false);
      setActive(null);
    }
  }

  const close = useCallback(() => {
    setOpen(false);
    setActive(null);
  }, []);

  useEffect(() => {
    if (!open) return;
    const toggle = toggleRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = "";
      toggle?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-full border border-navy/20 px-4 py-2 text-sm font-semibold text-charcoal transition-colors hover:border-racing-orange"
      >
        <span aria-hidden className="flex flex-col gap-[3px]">
          <span className="block h-0.5 w-4 -skew-x-12 bg-racing-orange" />
          <span className="block h-0.5 w-4 -skew-x-12 bg-racing-red" />
          <span className="block h-0.5 w-4 -skew-x-12 bg-navy" />
        </span>
        Menu
      </button>

      {mounted &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal={open}
            aria-label="Site navigation"
            aria-hidden={!open}
            inert={!open}
            className={`fixed inset-0 z-50 bg-navy transition-opacity duration-300 motion-reduce:transition-none ${
              open ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
        <div
          className={`mx-auto flex h-full max-w-7xl flex-col px-6 py-6 transition-transform duration-300 motion-reduce:transition-none sm:px-10 ${
            open ? "translate-y-0" : "translate-y-4"
          }`}
        >
          <div className="flex items-center justify-between">
            <Link href="/" onClick={close} className="text-sm font-bold uppercase tracking-widest text-white">
              Yanjun He
            </Link>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-semibold text-white transition-colors hover:border-racing-orange hover:text-racing-orange"
            >
              Close
              <span aria-hidden>✕</span>
            </button>
          </div>

          <div className="mt-6 grid min-h-0 flex-1 gap-10 lg:grid-cols-[1.2fr_1fr]">
            <nav aria-label="Site sections" className="min-h-0 overflow-y-auto pb-6">
              {SECTIONS.map((section) => (
                <div key={section.eyebrow} className="mb-8 last:mb-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-racing-orange">{section.eyebrow}</p>
                  <ul className="mt-3 flex flex-col">
                    {section.links.map((link) => {
                      const isCurrent =
                        pathname === link.href ||
                        (link.href !== "/" && pathname.startsWith(link.href + "/"));
                      return (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={close}
                            aria-current={isCurrent ? "page" : undefined}
                            onMouseEnter={() => setActive(link)}
                            onFocus={() => setActive(link)}
                            className={`group flex items-baseline gap-4 rounded-xl px-3 py-2 transition-colors hover:bg-white/5 ${
                              isCurrent ? "bg-white/10" : active?.href === link.href ? "bg-white/5" : ""
                            }`}
                          >
                            <span className={`font-mono text-sm ${isCurrent ? "text-racing-red" : "text-racing-orange"}`}>
                              {link.number}
                            </span>
                            <span
                              className={`text-2xl font-semibold tracking-tight transition-colors group-hover:text-racing-orange sm:text-3xl ${
                                isCurrent ? "text-racing-orange" : "text-white"
                              }`}
                            >
                              {link.label}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>

            <div className="hidden min-h-0 lg:block">
              <MenuPreviewPanel content={previewFor(active)} />
            </div>
          </div>
        </div>
          </div>,
          document.body,
        )}
    </>
  );
}
