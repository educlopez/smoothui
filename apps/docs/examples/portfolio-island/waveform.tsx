"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

const W = 48;
const H = 16;
const STEPS = 36;

/**
 * Three sine lines layered at different speeds and heights. Pinched at both
 * ends, they read as one living thread rather than three waves.
 */
const LINES = [
  { amp: 1, freq: 1.7, opacity: 1, speed: 2.4, width: 1.6 },
  { amp: 0.65, freq: 2.6, opacity: 0.5, speed: -1.7, width: 1.2 },
  { amp: 0.4, freq: 1.1, opacity: 0.35, speed: 3.3, width: 1 },
] as const;

const pathFor = (amp: number, freq: number, phase: number) => {
  let d = "";
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    // Ends pinned to the middle line, fullest in the centre.
    const envelope = Math.sin(Math.PI * t) ** 1.6;
    const y =
      H / 2 +
      amp * (H / 2 - 1.5) * envelope * Math.sin(t * freq * Math.PI * 2 + phase);
    d += `${i === 0 ? "M" : "L"}${(t * W).toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
};

/**
 * A thin waveform in brand-to-pink that ripples while a song plays and
 * eases down to a flat line when it stops. Drawn per frame only while it
 * moves; once flat it stops ticking.
 */
export function Waveform({
  className,
  playing,
}: {
  className?: string;
  playing: boolean;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const level = useRef(playing ? 1 : 0);

  useEffect(() => {
    const draw = (time: number) => {
      LINES.forEach((line, index) => {
        paths.current[index]?.setAttribute(
          "d",
          pathFor(
            level.current * line.amp,
            line.freq,
            (time / 1000) * line.speed
          )
        );
      });
    };
    if (reduce) {
      level.current = playing ? 0.6 : 0;
      draw(0);
      return;
    }
    const target = playing ? 1 : 0;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Ease the height toward its target; quicker to rise than to settle.
      const rate = target > level.current ? 6 : 3.5;
      level.current += (target - level.current) * (1 - Math.exp(-rate * dt));
      draw(now);
      if (target === 0 && level.current < 0.005) {
        level.current = 0;
        draw(now);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, reduce]);

  return (
    <svg
      aria-hidden="true"
      className={cn("h-3 w-7 shrink-0 overflow-visible", className)}
      fill="none"
      preserveAspectRatio="none"
      viewBox={`0 0 ${W} ${H}`}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--color-brand)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-pink)" }} />
        </linearGradient>
      </defs>
      {LINES.map((line, index) => (
        <path
          d={pathFor(0, line.freq, 0)}
          key={line.freq}
          opacity={line.opacity}
          ref={(node) => {
            paths.current[index] = node;
          }}
          stroke={`url(#${id})`}
          strokeLinecap="round"
          strokeWidth={line.width}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
