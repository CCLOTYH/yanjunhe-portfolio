"use client";

import { useEffect, useState } from "react";

type Details = readonly [string, string, string, string];

const DETAILS: Readonly<Record<string, Details | undefined>> = {
  "/admin/portfolio": ["Experiences, Projects, Skills, Evidence", "Related Content CRUD", "PostgreSQL / Prisma", "Protected Writes"],
  "/admin/projects": ["Project Records", "Create / Edit / Delete", "PostgreSQL", "Admin Token"],
  "/admin/blogs": ["Blog Articles", "Create / Edit / Delete", "JSON Files", "Public Read / Protected Write"],
  "/admin/contacts": ["Contact Messages", "Review / Delete", "JSON Files", "Protected Read / Write"],
};

const MODULES = [
  ["DATA", "left-0 top-0"],
  ["OPERATIONS", "right-0 top-0"],
  ["STORAGE", "bottom-0 left-0"],
  ["ACCESS", "bottom-0 right-0"],
] as const;
const SCRAMBLE_MS = 420;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>";

function Matrix({ details }: { details: Details }) {
  const [frame, setFrame] = useState<{ target: Details; text: readonly string[] } | null>(null);
  const [previous, setPrevious] = useState(details);
  const [changed, setChanged] = useState<readonly boolean[]>([]);
  if (details !== previous) {
    setChanged(details.map((text, index) => text !== previous[index]));
    setPrevious(details);
  }

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!changed.some(Boolean) || motion.matches) return;
    const start = performance.now();
    let id = 0;
    function tick(now: number) {
      const progress = motion.matches ? 1 : Math.min(1, (now - start) / SCRAMBLE_MS);
      if (progress === 1) {
        setFrame(null);
        return;
      }
      setFrame({
        target: details,
        text: details.map((text, index) => {
          if (!changed[index]) return text;
          const reveal = progress * (text.length + 4) - index * .6;
          return [...text].map((character, i) => (
            character === " " || i < reveal ? character : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
          )).join("");
        }),
      });
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [details, changed]);

  const displayed = frame?.target === details ? frame.text : details;
  return (
    <figure className="relative h-[310px] w-full" aria-label="Management Control Matrix">
      <svg aria-hidden="true" viewBox="0 0 360 310" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <g fill="none" stroke="#7389a9" strokeOpacity=".65" vectorEffect="non-scaling-stroke">
          <ellipse cx="180" cy="155" rx="83" ry="80" strokeDasharray="3 5" />
          <path d="M121 99L67 46M239 99L293 46M121 211L67 264M239 211L293 264" />
        </g>
        <g fill="#ff6a00">
          <circle cx="121" cy="99" r="3.5" /><circle cx="239" cy="99" r="3.5" />
          <circle cx="121" cy="211" r="3.5" /><circle cx="239" cy="211" r="3.5" />
        </g>
      </svg>
      <div className="absolute left-1/2 top-1/2 grid size-28 -translate-1/2 place-content-center rounded-full border border-racing-orange bg-navy text-center font-mono text-sm font-semibold leading-tight tracking-wide text-white">
        ADMIN<br />CONTROL
      </div>
      <dl className="absolute inset-0">
        {MODULES.map(([heading, position], i) => (
          <div key={heading} className={`absolute flex h-[88px] w-[38%] flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-500/65 bg-[#23304a] px-2 text-center ${position}`}>
            <dt className="font-mono text-xs font-semibold tracking-widest text-white">{heading}</dt>
            <dd className="min-h-8 max-w-full text-xs leading-4 text-white/80">
              <span className="sr-only">{details[i]}</span>
              <span aria-hidden="true" className="line-clamp-3 break-words">{displayed[i]}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function ManagementControlMatrix({ href }: { href?: string }) {
  const details = href ? DETAILS[href] : undefined;
  return details ? <Matrix details={details} /> : null;
}
