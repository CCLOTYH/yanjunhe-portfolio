"use client";

import { useEffect, useRef, useState } from "react";

export type RadarDimension = {
  label: string;
  value: number;
};

const WIDTH = 380;
const HEIGHT = 340;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const RADIUS = 120;
const LABEL_RADIUS = RADIUS + 32;
const RING_STEPS = [0.25, 0.5, 0.75, 1];
const MORPH_MS = 560;
const SCRAMBLE_MS = 420;
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>";

function axisPoint(index: number, count: number, radius: number, fraction = 1) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return {
    x: CENTER_X + Math.cos(angle) * radius * fraction,
    y: CENTER_Y + Math.sin(angle) * radius * fraction,
  };
}

function polygonPoints(values: number[]) {
  return values
    .map((value, index) => {
      const p = axisPoint(index, values.length, RADIUS, Math.max(0, Math.min(100, value)) / 100);
      return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
    })
    .join(" ");
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function instantFrame(apply: () => void) {
  const raf = requestAnimationFrame(apply);
  return () => cancelAnimationFrame(raf);
}

export function CapabilityRadar({ dimensions }: { dimensions: RadarDimension[] }) {
  const [values, setValues] = useState(() => dimensions.map((d) => d.value));
  const [labels, setLabels] = useState(() => dimensions.map((d) => d.label));
  const currentValuesRef = useRef(dimensions.map((d) => d.value));
  const currentLabelsRef = useRef(dimensions.map((d) => d.label));

  useEffect(() => {
    const targetValues = dimensions.map((d) => d.value);
    if (prefersReducedMotion()) {
      return instantFrame(() => {
        currentValuesRef.current = targetValues;
        setValues(targetValues);
      });
    }
    const from = [...currentValuesRef.current];
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / MORPH_MS);
      const eased = easeInOutCubic(progress);
      const next = from.map((value, i) => value + ((targetValues[i] ?? value) - value) * eased);
      currentValuesRef.current = next;
      setValues(next);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dimensions]);

  useEffect(() => {
    const targetLabels = dimensions.map((d) => d.label);
    if (prefersReducedMotion()) {
      return instantFrame(() => {
        currentLabelsRef.current = targetLabels;
        setLabels(targetLabels);
      });
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / SCRAMBLE_MS);
      const next = targetLabels.map((label, axisIndex) => {
        const reveal = progress * (label.length + 4) - axisIndex * 0.6;
        let text = "";
        for (let charIndex = 0; charIndex < label.length; charIndex++) {
          if (label[charIndex] === " " || charIndex < reveal) {
            text += label[charIndex];
          } else {
            text += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
          }
        }
        return text;
      });
      currentLabelsRef.current = next;
      setLabels(next);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setLabels(targetLabels);
        currentLabelsRef.current = targetLabels;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dimensions]);

  const count = values.length;

  return (
    <div className="relative mx-auto w-[min(100cqw,calc(100cqh*380/340),25.75rem)]" aria-hidden="true">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full">
        {RING_STEPS.map((step) => (
          <polygon
            key={step}
            points={polygonPoints(Array.from({ length: dimensions.length }, () => step * 100))}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth={step === 1 ? 1.2 : 0.8}
          />
        ))}
        {Array.from({ length: dimensions.length }, (_, index) => {
          const outer = axisPoint(index, dimensions.length, RADIUS);
          return (
            <line
              key={index}
              x1={CENTER_X}
              y1={CENTER_Y}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={0.8}
            />
          );
        })}
        <polygon
          points={polygonPoints(values)}
          fill="rgba(255,106,0,0.16)"
          stroke="#ff6a00"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {values.map((value, index) => {
          const p = axisPoint(index, count, RADIUS, Math.max(0, Math.min(100, value)) / 100);
          return <circle key={index} cx={p.x} cy={p.y} r={3} fill="#ff6a00" />;
        })}
      </svg>
      {values.map((value, index) => {
        const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
        const x = ((CENTER_X + Math.cos(angle) * LABEL_RADIUS) / WIDTH) * 100;
        const y = ((CENTER_Y + Math.sin(angle) * LABEL_RADIUS) / HEIGHT) * 100;
        return (
          <div
            key={index}
            className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <p className="whitespace-nowrap font-mono text-[10px] uppercase tracking-wider text-white/55">
              {labels[index]}
            </p>
            <p className="font-mono text-[11px] font-semibold text-racing-orange">
              {Math.round(value)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
