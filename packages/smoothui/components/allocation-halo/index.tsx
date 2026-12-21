"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import HaloField from "./field";

export interface AllocationSegment {
  ink: string;
  label: string;
  value: number;
}

export interface AllocationHaloProps {
  className?: string;
  segments: readonly AllocationSegment[];
}

const radius = 72;
const center = 103;
const circle = Math.PI * 2 * radius;

export default function AllocationHalo({
  segments,
  className,
}: AllocationHaloProps) {
  const reduced = useReducedMotion();
  const total = segments.reduce(
    (sum, item) => sum + Math.max(0, item.value),
    0,
  );
  const [picked, setPicked] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const active = preview ?? picked;
  let progress = 0;
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.25, ease: EASE_OUT };
  const focus = segments[active] ?? segments[0];
  return (
    <div
      className={cn(
        "dark grid w-full max-w-[37rem] grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] items-center gap-2 rounded-3xl border border-border bg-card p-3 text-foreground sm:grid-cols-[1.25fr_1fr] sm:gap-5 sm:p-6",
        className,
      )}
    >
      <div className="relative mx-auto w-full max-w-60">
        <HaloField
          active={active}
          reduced={Boolean(reduced)}
          segments={segments}
          total={total}
        />
        <svg
          aria-hidden="true"
          className="block w-full overflow-visible"
          viewBox="0 0 206 206"
        >
          {[49, 56, 88, 94].map((r) => (
            <circle
              className="stroke-border"
              cx={center}
              cy={center}
              fill="none"
              key={r}
              r={r}
              strokeDasharray={r % 2 ? "1 3" : undefined}
            />
          ))}
          {segments.map((item, index) => {
            const arc = (Math.max(0, item.value) / (total || 1)) * circle;
            const degrees = (progress / circle) * 360 - 90;
            progress += arc;
            if (arc <= 6) {
              return null;
            }
            return (
              <motion.g
                animate={{ opacity: index === active ? 1 : 0.19 }}
                initial={false}
                key={item.label}
                transition={transition}
              >
                <motion.circle
                  animate={{ opacity: index === active ? 1 : 0.72 }}
                  cx={center}
                  cy={center}
                  data-allocation-arc={index}
                  fill="none"
                  initial={false}
                  onPointerEnter={() => setPreview(index)}
                  onPointerLeave={() => setPreview(null)}
                  r={radius}
                  stroke={item.ink}
                  strokeDasharray={`${arc - 6} ${circle}`}
                  strokeWidth="24"
                  strokeOpacity=".16"
                  transform={`rotate(${degrees} ${center} ${center})`}
                  transition={transition}
                />
                <circle
                  className="pointer-events-none"
                  cx={center}
                  cy={center}
                  fill="none"
                  r={84}
                  stroke={item.ink}
                  strokeDasharray={`${Math.max(0, ((arc - 6) * 84) / radius)} ${circle * 2}`}
                  strokeOpacity=".75"
                  strokeWidth="0.8"
                  transform={`rotate(${degrees} ${center} ${center})`}
                />
              </motion.g>
            );
          })}
        </svg>
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 grid place-content-center text-center"
        >
          <div className="font-semibold text-2xl tabular-nums tracking-tight">
            {total ? (((focus?.value ?? 0) * 100) / total).toFixed(1) : "0"}%
          </div>
          <div className="text-[0.6rem] text-muted-foreground">
            {focus?.label}
          </div>
        </div>
      </div>
      <div>
        <div className="mb-2 font-semibold text-sm tracking-tight">
          Allocation
        </div>
        {segments.map((item, index) => (
          <button
            aria-pressed={active === index}
            className={cn(
              "focus-ring state-transition flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-xs outline-none",
              active === index
                ? "bg-muted text-foreground"
                : "text-muted-foreground",
            )}
            data-allocation-row={index}
            key={item.label}
            onBlur={() => setPreview(null)}
            onClick={() => setPicked(index)}
            onFocus={() => setPreview(index)}
            onPointerEnter={() => setPreview(index)}
            onPointerLeave={() => setPreview(null)}
            type="button"
          >
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.ink }}
            />
            {item.label}
            <span className="ml-auto tabular-nums">{item.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
