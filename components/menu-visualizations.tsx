"use client";

import { useEffect, useState, type CSSProperties } from "react";

export type MenuVisualization = "connection" | "request" | "editorial";

const nodes = [
  { x: 50, y: 14 },
  { x: 19, y: 79 },
  { x: 81, y: 79 },
];

const delay = (ms: number) => ({ "--preview-delay": `${ms}ms` }) as CSSProperties;

function Hub({ center, labels }: { center: string; labels: string[] }) {
  return (
    <div className="relative h-40 w-full rounded-lg border border-white/10 bg-navy/50">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full">
        <path d="M0 25H100M0 50H100M0 75H100M25 0V100M50 0V100M75 0V100" stroke="white" opacity=".08" vectorEffect="non-scaling-stroke" />
        {labels.map((_, i) => {
          const { x, y } = nodes[i];
          return (
            <g key={i} style={delay(i * 140)}>
              <path className="preview-wire" d={`M50 50L${x} ${y}`} pathLength={1} fill="none" stroke="#ff6a00" vectorEffect="non-scaling-stroke" />
              <circle className="preview-pulse" cx="50" cy="50" r="1.2" fill="#ff6a00" style={{ "--signal-x": `${x - 50}px`, "--signal-y": `${y - 50}px` } as CSSProperties} />
            </g>
          );
        })}
      </svg>
      <span className="absolute left-1/2 top-1/2 -translate-1/2 whitespace-nowrap rounded-full border border-racing-orange bg-navy px-3 py-1.5 font-mono text-xs text-white">{center}</span>
      {labels.map((label, i) => (
        <span key={i} style={{ ...delay(360 + i * 140), left: `${nodes[i].x}%`, top: `${nodes[i].y}%` }} className="preview-node absolute max-w-[34%] -translate-1/2 truncate rounded-md border border-white/25 bg-navy px-2 py-1.5 text-xs text-white">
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
  "Client Form",
  "POST /api/contacts",
  "Input Validation",
  "saveContact",
  "data/contacts.json",
  "HTTP Response",
];

export function ApiRequestLifecycle() {
  return (
    <figure className="space-y-3">
      <ol className="preview-lifecycle relative space-y-1 font-mono text-xs text-white">
        {stages.map((stage, i) => (
          <li key={stage} style={delay(i * 145)} className="preview-node relative flex h-[30px] items-center gap-3 rounded-md border border-white/15 bg-navy/70 px-3">
            <span aria-hidden="true" className="preview-stage-signal size-1.5 shrink-0 rounded-full bg-racing-orange/60" />
            {stage}
          </li>
        ))}
      </ol>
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
      <Hub center="Knowledge Hub" labels={articles?.map((article) => article.title) ?? []} />
      {articles?.length ? (
        <ul className="space-y-1 text-xs text-white">
          {articles.map((article) => (
            <li key={article.slug} className="flex items-start justify-between gap-3">
              <span className="line-clamp-2 min-w-0 break-words">{article.title}</span>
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

export function MenuVisualizationStage({ kind }: { kind: MenuVisualization }) {
  return (
    <div className="mt-6 grid min-h-0 flex-1 overflow-auto">
      <div className="my-auto w-full max-w-[25.75rem] justify-self-center">
        {kind === "connection" && <ConnectionNetwork />}
        {kind === "request" && <ApiRequestLifecycle />}
        {kind === "editorial" && <EditorialKnowledgeMap />}
      </div>
    </div>
  );
}
