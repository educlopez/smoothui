"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export interface RippleMeshProps {
  amplitude?: number;
  className?: string;
  cycleMs?: number;
  running?: boolean;
}

const rows = 22;
const columns = 9;
function point(u: number, v: number, phase: number, amplitude: number) {
  const center = -0.3 + phase * 1.63;
  const local = u - center;
  const envelope = Math.exp(-local * local * 32);
  const edge = Math.sin(Math.PI * u) ** 0.7;
  const settle = 1 - Math.max(0, Math.min(1, (phase - 0.81) / 0.19));
  const wave =
    amplitude *
    settle *
    envelope *
    edge *
    (0.73 + 0.27 * Math.cos(v * Math.PI)) *
    Math.cos(local * 17);
  return [94 + u * 239 - v * 66, 104 - u * 77 + v * 45 - wave] as const;
}
function line(
  isLength: boolean,
  fixed: number,
  phase: number,
  amplitude: number,
) {
  const samples = isLength ? 34 : 8;
  let path = "";
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const [x, y] = point(
      isLength ? t : fixed,
      isLength ? fixed : t,
      phase,
      amplitude,
    );
    path += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return path;
}
const grid = [
  ...Array.from({ length: columns + 1 }, (_, index) => ({
    id: `length-${index}`,
    longitudinal: true,
    offset: index / columns,
  })),
  ...Array.from({ length: rows + 1 }, (_, index) => ({
    id: `cross-${index}`,
    longitudinal: false,
    offset: index / rows,
  })),
];

export default function RippleMesh({
  className,
  amplitude = 54,
  cycleMs = 4100,
  running = true,
}: RippleMeshProps) {
  const reduced = useReducedMotion();
  const mesh = useRef<SVGGElement>(null);
  const count = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    const host = mesh.current;
    const paths = host ? Array.from(host.children) : [];
    const update = (phase: number) => {
      for (const [index, cell] of grid.entries()) {
        paths[index]?.setAttribute(
          "d",
          line(cell.longitudinal, cell.offset, phase, amplitude),
        );
      }
      const mark = Math.max(0, Math.min(1, (phase - 0.15) / 0.7));
      const height = Math.round(Math.sin(mark * Math.PI) * amplitude);
      if (count.current) {
        count.current.textContent = `${height.toString().padStart(2, "0")} px`;
      }
    };
    if (reduced || !running || !host) {
      update(1);
      return;
    }
    const start = performance.now();
    const length = Math.max(800, cycleMs);
    let frame = 0;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
    });
    observer.observe(host);
    const loop = (now: number) => {
      if (visible) {
        update(
          Math.min(
            1,
            ((now - start + length * 0.29) % length) / (length * 0.7),
          ),
        );
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [amplitude, cycleMs, reduced, running]);
  return (
    <figure
      className={cn("w-full max-w-[31rem] text-foreground", className)}
      data-ripple-mesh=""
    >
      <svg
        aria-hidden="true"
        className="w-full overflow-visible"
        viewBox="0 0 360 170"
        fill="none"
        stroke="currentColor"
        strokeWidth=".62"
      >
        <g ref={mesh}>
          {grid.map((cell) => (
            <path
              d={line(cell.longitudinal, cell.offset, 1, 0)}
              key={cell.id}
              strokeOpacity={
                cell.offset === 0 || cell.offset === 1 ? ".75" : ".27"
              }
            />
          ))}
        </g>
      </svg>
      <figcaption className="flex items-center justify-center gap-2 font-mono text-[10px] text-muted-foreground tracking-wide">
        Wave height{" "}
        <output
          ref={count}
          aria-live="off"
          className="min-w-[4ch] text-foreground tabular-nums"
        >
          00 px
        </output>
      </figcaption>
    </figure>
  );
}
