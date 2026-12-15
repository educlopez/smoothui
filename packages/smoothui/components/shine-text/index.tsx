"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useRef } from "react";
import {
  DURATION_INSTANT,
  EASE_LINEAR,
  useLoopInView,
} from "../../lib/animation";

export interface ShineTextProps {
  /** Base text color (any CSS color). */
  baseColor?: string;
  children: string;
  className?: string;
  /** Duration of one sweep, in seconds. */
  duration?: number;
  /** Pause between sweeps, in seconds. */
  repeatDelay?: number;
  /** Color of the sweeping highlight band. */
  shineColor?: string;
}

export default function ShineText({
  children,
  className,
  duration = 2.5,
  repeatDelay = 0.6,
  baseColor = "var(--color-muted-foreground)",
  shineColor = "var(--color-foreground)",
}: ShineTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useLoopInView(ref);
  const playing = !reduce && inView;
  const start = "125%";
  return (
    <span
      className={cn("relative inline-block max-w-full", className)}
      ref={ref}
      style={{ color: baseColor }}
    >
      {children}
      <motion.span
        animate={{ backgroundPositionX: playing ? [start, "-25%"] : start }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none bg-clip-text text-transparent motion-reduce:hidden forced-colors:hidden"
        initial={false}
        style={{
          backgroundImage: `linear-gradient(112deg, transparent 37%, color-mix(in oklab, ${shineColor} 40%, transparent) 46%, ${shineColor} 50%, color-mix(in oklab, ${shineColor} 58%, transparent) 54%, transparent 64%)`,
          backgroundPositionX: start,
          backgroundSize: "285% 100%",
          WebkitTextFillColor: "transparent",
        }}
        transition={
          playing
            ? {
                duration,
                ease: EASE_LINEAR,
                repeat: Number.POSITIVE_INFINITY,
                repeatDelay,
              }
            : DURATION_INSTANT
        }
      >
        {children}
      </motion.span>
    </span>
  );
}
