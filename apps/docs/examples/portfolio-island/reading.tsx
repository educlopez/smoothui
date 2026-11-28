"use client";
import { motion, useReducedMotion } from "motion/react";
import { Rotating } from "./status";

const RADIUS = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
interface Reading {
  progress: number;
  section: string;
}
export function ReadingPill({
  onOpen,
  reading,
}: {
  onOpen: () => void;
  reading: Reading;
}) {
  const reduce = useReducedMotion();
  const text = "Reading";
  const percent = Math.round(reading.progress * 100);
  return (
    <motion.button
      aria-label={`${text} ${percent}%`}
      className="flex items-center gap-2 rounded-xs py-1 pr-3 pl-1 outline-none focus-visible:ring-2 focus-visible:ring-brand"
      data-sound="tap-soft"
      onClick={onOpen}
      type="button"
      whileTap={reduce ? undefined : { scale: 0.95 }}
    >
      <svg
        aria-hidden="true"
        className="size-5 shrink-0 -rotate-90"
        viewBox="0 0 20 20"
      >
        <circle
          className="stroke-foreground/15"
          cx="10"
          cy="10"
          fill="none"
          r={RADIUS}
          strokeWidth="2.5"
        />
        <circle
          cx="10"
          cy="10"
          fill="none"
          r={RADIUS}
          stroke="var(--color-brand)"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - reading.progress)}
          strokeLinecap="round"
          strokeWidth="2.5"
          style={{ transition: "stroke-dashoffset 150ms ease-out" }}
        />
      </svg>
      <span className="max-w-[200px] sm:max-w-[300px]">
        <Rotating
          className="truncate text-foreground/90 text-xs"
          text={reading.section || text}
        />
      </span>
      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
        {percent}%
      </span>
    </motion.button>
  );
}
