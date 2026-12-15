"use client";

import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

const query = "(prefers-reduced-motion: reduce)";
const motionPreference = () => matchMedia(query).matches;

function subscribeMotion(notify: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const timing = { deconstruct: 140, scramble: 80, reconstruct: 180 } as const;
type Phase = keyof typeof timing;
type Preview<T> = { family: string; value: T };
type Transition<T> = { shown: Preview<T>; phase: Phase | null };

const columns = 9;
const rows = 8;
const tiles = Array.from({ length: columns * rows }, (_, i) => ({
  x: (i % columns) / columns,
  y: Math.floor(i / columns) / rows,
  order: ((i * 17) % 23) / 22,
  accent: i % 17 === 3,
}));

export function MenuMosaic<T>({ preview, render }: {
  preview: Preview<T> | null;
  render: (value: T) => ReactNode;
}) {
  const reduced = useSyncExternalStore(subscribeMotion, motionPreference, () => true);
  const mask = useId();
  const [transition, setTransition] = useState<Transition<T> | null>(null);
  const [requestedFamily, setRequestedFamily] = useState<string | null>(null);
  const family = preview?.family ?? null;

  if (family !== requestedFamily || (reduced && transition?.phase)) {
    setRequestedFamily(family);
    if (!preview || reduced || !transition) {
      setTransition(preview ? { shown: preview, phase: null } : null);
    } else if (!transition.phase && transition.shown.family !== family) {
      setTransition({ ...transition, phase: "deconstruct" });
    } else if (transition.phase === "reconstruct" && transition.shown.family !== family) {
      setTransition({ ...transition, phase: "scramble" });
    }
  } else if (preview && transition && !transition.phase && transition.shown.value !== preview.value) {
    setTransition({ shown: preview, phase: null });
  }

  const phase = transition?.phase ?? null;

  const [ready, setReady] = useState<Phase | null>(null);
  useEffect(() => {
    if (!phase) return;
    const timer = window.setTimeout(() => setReady(phase), timing[phase]);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (ready) {
    setReady(null);
    if (transition && phase === ready && preview) {
      if (phase === "deconstruct") setTransition({ ...transition, phase: "scramble" });
      if (phase === "scramble") setTransition({ shown: preview, phase: "reconstruct" });
      if (phase === "reconstruct") setTransition(
        transition.shown.family === preview.family
          ? { shown: preview, phase: null }
          : { ...transition, phase: "deconstruct" },
      );
    }
  }

  if (!preview) return null;
  const shown = phase && transition?.shown.family !== family ? transition?.shown : preview;
  const animated = reduced ? null : phase;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" data-mosaic-phase={animated || undefined}>
      {animated && (
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <defs>
            <mask id={mask} maskContentUnits="objectBoundingBox" maskUnits="objectBoundingBox" x="0" y="0" width="1" height="1" style={{ maskType: "alpha" }}>
              {tiles.map(({ x, y, order }, i) => (
                <rect key={i} className="menu-mask-tile" x={x} y={y} width={1 / columns + .001} height={1 / rows + .001}
                  fill="white" style={{ "--tile-order": order } as CSSProperties} />
              ))}
            </mask>
          </defs>
        </svg>
      )}
      <div
        className="flex min-h-0 flex-1 flex-col"
        aria-hidden={shown?.family !== family || phase === "scramble" || undefined}
        style={animated ? { maskImage: `url("#${mask}")` } : undefined}
      >
        {shown && render(shown.value)}
      </div>
      {animated && (
        <svg aria-hidden="true" viewBox="0 0 90 80" preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-6 bottom-0 h-[calc(100%-1.5rem)] w-full">
          {tiles.filter((_, i) => i % 3 !== 0).map(({ x, y, order, accent }, i) => (
            <rect key={i} className="menu-mosaic-mark" x={x * 90 + .8} y={y * 80 + .8} width="8.4" height="8.4"
              fill={accent ? "#bf673c" : "#526684"} style={{ "--tile-order": order } as CSSProperties} />
          ))}
        </svg>
      )}
    </div>
  );
}
