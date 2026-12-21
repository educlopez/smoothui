"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { EASE_IN_OUT, EASE_OUT } from "../../lib/animation";

export interface AssemblyLoaderProps {
  active?: boolean;
  className?: string;
  messages: readonly string[];
  pieces?: "mixed" | "square";
}

const planes = [
  { id: "foundation", y: 70 },
  { id: "middle", y: 57 },
  { id: "cap", y: 44 },
];
const poses = [1, 2, 3, 3, 2, 1, 1];
const parts = {
  split: [
    { cols: 1, id: "near", offset: -18, rows: 2, u: 0, v: 0 },
    { cols: 1, id: "far", offset: 20, rows: 2, u: 1, v: 0 },
  ],
  square: [{ cols: 2, id: "square", offset: 24, rows: 2, u: 0, v: 0 }],
};
type Part = (typeof parts.square)[number];

function Plate({
  top,
  left,
  right,
  part,
}: {
  top: string;
  left: string;
  right: string;
  part: Part;
}) {
  const point = (column: number, row: number, z = 0) =>
    [54 + (column - row) * 18.5, 10 + (column + row) * 9.25 + z] as const;
  const { u, v, cols, rows } = part;
  const a = point(u, v),
    b = point(u + cols, v),
    c = point(u + cols, v + rows),
    d = point(u, v + rows);
  const join = (points: (readonly [number, number])[]) =>
    points.map((xy) => xy.join(",")).join(" ");
  const studs = Array.from({ length: cols * rows }, (_, i) =>
    point(u + (i % cols) + 0.5, v + Math.floor(i / cols) + 0.5),
  );
  return (
    <>
      <polygon
        points={join([
          d,
          c,
          point(u + cols, v + rows, 13),
          point(u, v + rows, 13),
        ])}
        fill={left}
      />
      <polygon
        points={join([
          c,
          b,
          point(u + cols, v, 13),
          point(u + cols, v + rows, 13),
        ])}
        fill={right}
      />
      <polygon points={join([a, b, c, d])} fill={top} />
      <polyline
        points={join([d, c, b])}
        stroke="var(--color-on-brand)"
        strokeOpacity=".36"
      />
      {studs.map(([x, y]) => (
        <g key={`${x}:${y}`}>
          <path d={`M${x - 6} ${y - 2}v4a6 2.8 0 0 0 12 0v-4Z`} fill={right} />
          <ellipse cx={x} cy={y - 2} rx="6" ry="2.8" fill={top} />
          <path
            d={`M${x - 4.9} ${y - 3.1}q4.9-2.6 9.8 0`}
            fill="none"
            stroke="var(--color-on-brand)"
            strokeOpacity=".52"
          />
        </g>
      ))}
    </>
  );
}
export default function AssemblyLoader({
  className,
  messages,
  active = true,
  pieces = "mixed",
}: AssemblyLoaderProps) {
  const identity = useId();
  const id = (suffix: string) => `${identity}-${suffix}`;
  const paint = (suffix: string) => `url(#${id(suffix)})`;
  const [pose, setPose] = useState(2);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!active || reduced) {
      return;
    }
    const timer = window.setInterval(() => setPose((i) => i + 1), 890);
    return () => window.clearInterval(timer);
  }, [active, reduced]);
  const count = reduced || !active ? 3 : (poses[pose % poses.length] ?? 1);
  const line = messages.length
    ? (messages[Math.floor(pose / 2) % messages.length] ?? "")
    : "";
  return (
    <div
      className={cn(
        "flex w-52 flex-col items-center text-foreground",
        className,
      )}
      data-assembly-loader=""
    >
      <svg
        aria-hidden="true"
        className="h-[9rem] w-40 overflow-visible"
        viewBox="0 0 108 146"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth=".55"
      >
        <defs>
          <linearGradient id={id("top")} x2="0.8" y2="1">
            <stop stopColor="color-mix(in oklch,var(--color-brand) 12%,var(--color-card))" />
            <stop
              offset="1"
              stopColor="color-mix(in oklch,var(--color-brand) 27%,var(--color-card))"
            />
          </linearGradient>
          <linearGradient id={id("left")} x2="0" y2="1">
            <stop stopColor="color-mix(in oklch,var(--color-brand) 31%,var(--color-card))" />
            <stop
              offset="1"
              stopColor="color-mix(in oklch,var(--color-brand) 29%,var(--color-muted))"
            />
          </linearGradient>
          <linearGradient id={id("right")} x2="0" y2="1">
            <stop stopColor="color-mix(in oklch,var(--color-brand) 42%,var(--color-card))" />
            <stop
              offset="1"
              stopColor="color-mix(in oklch,var(--color-foreground) 17%,var(--color-card))"
            />
          </linearGradient>
          <filter
            id={id("shadow")}
            x="-50%"
            y="-70%"
            width="200%"
            height="240%"
          >
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <ellipse
          cx="54"
          cy="126"
          rx="34"
          ry="5"
          fill="currentColor"
          opacity=".14"
          stroke="none"
          filter={paint("shadow")}
        />
        {planes.map(({ id: key, y }, i) => (
          <g key={key} transform={`translate(0 ${y})`}>
            <AnimatePresence initial={false}>
              {i < count
                ? (pieces === "mixed" && i === 1
                    ? parts.split
                    : parts.square
                  ).map((part, order) => (
                    <motion.g
                      key={part.id}
                      data-assembly-layer={key}
                      data-stud-count={part.cols * part.rows}
                      initial={
                        reduced
                          ? false
                          : { opacity: 0, rotate: -8, x: part.offset, y: -36 }
                      }
                      animate={
                        reduced
                          ? { opacity: 1, rotate: 0, x: 0, y: 0 }
                          : {
                              opacity: [0, 1, 1, 1],
                              rotate: [-8, -2, 0, 0],
                              x: [part.offset, 0, 0, 0],
                              y: [-36, -16, 1.3, 0],
                            }
                      }
                      exit={
                        reduced
                          ? { opacity: 0 }
                          : {
                              opacity: [1, 1, 1, 0],
                              rotate: [0, 0, -2, -8],
                              x: [0, 0, 0, -part.offset],
                              y: [0, -4, -16, -36],
                            }
                      }
                      transition={{
                        delay: reduced ? 0 : order * 0.115,
                        duration: reduced ? 0 : 0.53,
                        ease: EASE_IN_OUT,
                        times: [0, 0.38, 0.82, 1],
                      }}
                      style={{ originX: "54px", originY: "29px" }}
                    >
                      <Plate
                        part={part}
                        top={paint("top")}
                        left={paint("left")}
                        right={paint("right")}
                      />
                    </motion.g>
                  ))
                : null}
            </AnimatePresence>
          </g>
        ))}
      </svg>
      <span className="sr-only" role="status">
        {messages[0]}
      </span>
      <div
        aria-hidden="true"
        className="relative grid h-5 w-full overflow-hidden text-center text-muted-foreground text-xs"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={line}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -6 }}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            transition={{ duration: reduced ? 0 : 0.24, ease: EASE_OUT }}
          >
            {line}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
