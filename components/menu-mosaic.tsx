"use client";

import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

const query = "(prefers-reduced-motion: reduce)";
const motionPreference = () => matchMedia(query).matches;

function subscribeMotion(notify: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const timing = { deconstruct: 120, scramble: 40, reconstruct: 160 } as const;
type Phase = keyof typeof timing;
type Preview<T> = { family: string; value: T };
type Transition<T> = { shown: Preview<T>; phase: Phase | null };

// Each path carries interleaved fragments across the artwork. The browser
// animates these 16 paths rather than thousands of separate SVG elements.
const columns = 60;
const rows = 70;
const groupCount = 16;

function noise(seed: number) {
  let n = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

const fragments = Array.from({ length: groupCount }, () => "");
for (let row = 0; row < rows; row++) {
  // Offset the boundaries of each row so gaps never form long vertical seams.
  const offset = (noise(row + 1) % 61) / 100;
  for (let column = 0; column <= columns; column++) {
    const left = Math.max(0, (column - offset) / columns);
    const right = Math.min(1, (column + 1 - offset) / columns);
    if (right <= left) continue;
    const group = noise(row * (columns + 1) + column + rows) % groupCount;
    const x = left.toFixed(5);
    const y = (row / rows).toFixed(5);
    const width = (right - left + .00015).toFixed(5);
    const height = (1 / rows + .00015).toFixed(5);
    fragments[group] += `M${x} ${y}h${width}v${height}h-${width}z`;
  }
}

export function MenuMosaic<T>({ preview, render }: {
  preview: Preview<T> | null;
  render: (value: T) => ReactNode;
}) {
  const reduced = useSyncExternalStore(subscribeMotion, motionPreference, () => true);
  const mask = useId();
  const displacement = useId();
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
  const shown = phase === "deconstruct" || phase === "scramble" ? transition?.shown : preview;
  const animated = reduced ? null : phase;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" data-mosaic-phase={animated || undefined}>
      {animated && (
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <defs>
            <mask id={mask} maskContentUnits="objectBoundingBox" maskUnits="objectBoundingBox" x="0" y="0" width="1" height="1" style={{ maskType: "alpha" }}>
              {fragments.map((path, i) => (
                <path key={i} className="menu-pixel-group" d={path} fill="white"
                  style={{
                    "--pixel-order": i / (groupCount - 1),
                    "--pixel-remnant": i === 3 || i === 11 ? .48 : 0,
                    "--pixel-x": `${(noise(i + 200) % 13 - 6) / 500}px`,
                    "--pixel-y": `${(noise(i + 400) % 13 - 6) / 550}px`,
                  } as CSSProperties} />
              ))}
            </mask>
            <filter id={displacement} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency=".14" numOctaves="1" seed="19" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
      )}
      <div
        className="flex min-h-0 flex-1 flex-col"
        aria-hidden={shown?.family !== family || phase === "scramble" || undefined}
        style={animated ? { maskImage: `url("#${mask}")` } : undefined}
      >
        <div className="flex min-h-0 flex-1 flex-col"
          style={animated === "scramble" ? { filter: `url("#${displacement}")` } : undefined}>
          {shown && render(shown.value)}
        </div>
      </div>
    </div>
  );
}
