"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { ManagementControlMatrix } from "./management-control-matrix";
import { ApplicationPipeline, MilestoneMonitor } from "./operational-previews";

export type MenuVisualization = "connection" | "request" | "editorial" | "pipeline" | "milestones" | "management";

const nodes = [
  { x: 50, y: 13 },
  { x: 20, y: 82 },
  { x: 80, y: 82 },
];

const delay = (ms: number) => ({ "--preview-delay": `${ms}ms` }) as CSSProperties;

function Hub({ center, labels, editorial = false }: { center: string; labels: string[]; editorial?: boolean }) {
  const positions = editorial && labels.length === 2
    ? [{ x: 27, y: 22 }, { x: 74, y: 79 }]
    : nodes;

  return (
    <div className={`relative w-full rounded-lg border border-white/10 bg-navy/50 ${editorial ? "h-64 xl:h-[304px]" : "h-72 xl:h-80"}`}>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full">
        <path d="M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100" stroke="white" opacity=".08" vectorEffect="non-scaling-stroke" />
        <g fill="none" stroke="#7389a9" strokeWidth=".25" opacity=".55">
          <circle cx="50" cy="50" r="16" />
          <circle cx="50" cy="50" r="23" strokeDasharray=".7 1.5" />
          <path d="M50 25v4m0 42v4M25 50h4m42 0h4" />
        </g>
        {labels.map((_, i) => {
          const { x, y } = positions[i];
          return (
            <g key={i} style={delay(i * 140)}>
              <path className="preview-wire" d={`M50 50L${x} ${y}`} pathLength={1} fill="none" stroke="#ff6a00" vectorEffect="non-scaling-stroke" />
              <circle className="preview-pulse" cx="50" cy="50" r="1.2" fill="#ff6a00" style={{ "--signal-x": `${x - 50}px`, "--signal-y": `${y - 50}px` } as CSSProperties} />
            </g>
          );
        })}
      </svg>
      <span className={`absolute left-1/2 top-1/2 grid -translate-1/2 place-items-center rounded-full border border-racing-orange bg-navy text-center font-mono text-white shadow-[0_0_0_5px_#101b32]${editorial ? " size-24 px-2 text-sm" : " size-24 text-3xl font-semibold"}`}>
        {center}
      </span>
      {labels.map((label, i) => (
        <span key={i} style={{ ...delay(360 + i * 140), left: `${positions[i].x}%`, top: `${positions[i].y}%` }} className="preview-node absolute w-max max-w-[36%] -translate-1/2 rounded-md border border-white/25 bg-navy px-2.5 py-2 text-center text-sm leading-tight text-white">
          {label}
        </span>
      ))}
    </div>
  );
}

export function ConnectionNetwork() {
  return (
    <figure className="space-y-3">
      <Hub center="YH" labels={["Email", "LinkedIn", "Contact Form"]} />
      <figcaption className="font-mono text-xs text-white/70">Connection network · conceptual channels</figcaption>
    </figure>
  );
}

const stages = [
  { title: "Client Form", detail: "JSON payload", position: "col-start-1 row-start-1" },
  { title: "POST /api/contacts", position: "col-start-2 row-start-1" },
  { title: "Input Validation", detail: "validateContact", position: "col-start-2 row-start-2" },
  { title: "saveContact", detail: "Queue write", position: "col-start-1 row-start-2" },
  { title: "JSON Storage", detail: "data/contacts.json", position: "col-start-1 row-start-3" },
  { title: "HTTP Response", detail: "201 Created", position: "col-start-2 row-start-3" },
];

const circuitPath = "M25 13H75V50H25V87H75";

export function ApiRequestLifecycle() {
  return (
    <figure className="space-y-3">
      <div className="relative">
        <ol className="relative grid h-72 grid-cols-2 grid-rows-3 gap-x-10 gap-y-7 xl:h-[328px]">
          {stages.map(({ title, detail, position }, i) => (
            <li key={title} style={delay(i * 145)} className={`preview-node z-10 flex min-w-0 flex-col justify-center rounded-lg border bg-navy px-3 ${position}`}>
              <span className="font-mono text-xs text-racing-orange">0{i + 1}</span>
              <span className="break-words text-sm font-semibold leading-tight text-white">{title}</span>
              {detail && <span className="mt-1 break-words font-mono text-xs leading-tight text-white/70">{detail}</span>}
            </li>
          ))}
        </ol>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="preview-circuit pointer-events-none absolute inset-0 !m-0 size-full">
          <path d={circuitPath} fill="none" stroke="#b76639" vectorEffect="non-scaling-stroke" />
          <path d="M49 12L51 13L49 14M74 30L75 32L76 30M51 49L49 50L51 51M24 67L25 69L26 67M49 86L51 87L49 88" fill="none" stroke="#ff6a00" vectorEffect="non-scaling-stroke" />
          <circle className="preview-circuit-signal" r="1" fill="#ff6a00">
            <animateMotion dur="725ms" path={circuitPath} fill="remove" />
          </circle>
        </svg>
      </div>
      <figcaption className="space-y-1 text-xs text-white/75">
        <p className="font-mono text-racing-orange">201 Created · ok: true</p>
        <p>Thanks, your message has been sent. I will get back to you soon.</p>
        <p>REST form · the Server Action calls validation and storage directly.</p>
      </figcaption>
    </figure>
  );
}

type Article = { slug: string; title: string; createdAt: string };
let articleRequest: Promise<Article[]> | undefined;

function recentArticles() {
  return articleRequest ??= fetch("/api/blogs")
    .then(async (response) => {
      if (!response.ok) throw new Error("Blog preview unavailable");
      const posts: Article[] = await response.json();
      return posts.slice(0, 3).map(({ slug, title, createdAt }) => ({ slug, title, createdAt }));
    })
    .catch((error) => {
      articleRequest = undefined;
      throw error;
    });
}

export function EditorialKnowledgeMap() {
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    recentArticles().then(
      (posts) => { if (active) setArticles(posts); },
      () => { if (active) setUnavailable(true); },
    );
    return () => { active = false; };
  }, []);

  return (
    <figure className="space-y-3">
      <Hub editorial center="Knowledge Hub" labels={articles?.map((article, i) => {
        if (article.slug === "last-mile-delivery-reflections") return `0${i + 1} Last-Mile Delivery`;
        if (article.slug === "cloud-computing-notes") return `0${i + 1} Cloud Computing`;
        return `Article 0${i + 1}`;
      }) ?? []} />
      {articles?.length ? (
        <ul className="space-y-1 text-xs text-white">
          {articles.map((article, i) => (
            <li key={article.slug} className="flex items-start justify-between gap-3">
              <span className="min-w-0 break-words"><span aria-hidden="true" className="mr-2 font-mono text-racing-orange">0{i + 1}</span>{article.title}</span>
              <time dateTime={article.createdAt} className="shrink-0 font-mono text-white/65">
                {new Date(article.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <figcaption className="text-xs text-white/70">
          {unavailable ? "Recent articles are temporarily unavailable." : articles ? "No articles have been published yet." : "Loading recent public articles…"}
        </figcaption>
      )}
    </figure>
  );
}

export function MenuVisualizationStage({ kind, href }: { kind: MenuVisualization; href?: string }) {
  return (
    <div className="mt-6 grid min-h-0 flex-1 overflow-auto [container-type:size]">
      <div className="mt-[clamp(0px,calc((100cqh-380px)/3),40px)] w-full max-w-[25.75rem] self-start justify-self-center">
        {kind === "connection" && <ConnectionNetwork />}
        {kind === "request" && <ApiRequestLifecycle />}
        {kind === "editorial" && <EditorialKnowledgeMap />}
        {kind === "pipeline" && <ApplicationPipeline />}
        {kind === "milestones" && <MilestoneMonitor />}
        {kind === "management" && <ManagementControlMatrix href={href} />}
      </div>
    </div>
  );
}
