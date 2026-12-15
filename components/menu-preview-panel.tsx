"use client";

import { RacingStripes } from "@/components/racing-stripes";
import { CapabilityRadar, type RadarDimension } from "@/components/capability-radar";

import { MenuVisualizationStage, type MenuVisualization } from "@/components/menu-visualizations";

export type MenuPreviewContent = {
  eyebrow: string;
  title: string;
  description: string;
  href?: string;
  visualization?: MenuVisualization;
  profile?: RadarDimension[];
};

export function MenuPreviewPanel({ content }: { content: MenuPreviewContent | null }) {
  return (
    <aside
      aria-hidden={content === null}
      className="flex h-full flex-col justify-between rounded-3xl border border-white/15 bg-white/5 p-7 backdrop-blur-sm"
    >
      <div>
        <RacingStripes dark className="mb-6" />
        {content ? (
          <div key={`${content.eyebrow}-${content.title}`} className="menu-preview-swap">
            <p className="inline-flex w-fit items-center rounded-full bg-racing-orange px-3 py-1 text-xs font-semibold text-charcoal">
              {content.eyebrow}
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white">{content.title}</h2>
            <p className="mt-4 max-w-md text-base leading-8 text-white/70">{content.description}</p>
          </div>
        ) : (
          <p className="max-w-md text-base leading-8 text-white/50">
            Hover or focus a destination to preview it here.
          </p>
        )}
      </div>
      {content?.visualization ? <MenuVisualizationStage kind={content.visualization} /> : (
      <div className={content?.profile ? "mt-6 flex min-h-0 flex-1 flex-col" : "mt-8"}>
        {content?.profile ? (
          <>
            <div className="grid min-h-0 flex-1 place-items-center [container-type:size]">
              <CapabilityRadar dimensions={content.profile} />
            </div>
            <p className="mt-2 shrink-0 text-center font-mono text-[10px] uppercase tracking-wider text-white/40">
              relative emphasis per section — not measured skill scores
            </p>
          </>
        ) : (
          <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/25 text-center">
            <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/60">preview slot</span>
            <p className="max-w-xs px-4 text-xs leading-5 text-white/45">
              Reserved for future live visualizations — milestone charts, job-tracker analytics.
            </p>
          </div>
        )}
      </div>
      )}
    </aside>
  );
}
