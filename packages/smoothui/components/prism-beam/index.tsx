"use client";
import { cn } from "@repo/smoothui-utils";
import { motion } from "motion/react";
import { type ComponentPropsWithRef, useRef } from "react";
import {
  DURATION_INSTANT,
  EASE_LINEAR,
  useLoopInView,
} from "../../lib/animation";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";
export type PrismBeamProps = ComponentPropsWithRef<"div"> & {
  active?: boolean;
  reverse?: boolean;
  thickness?: number;
  glow?: boolean;
  spectrum?: string;
};
export default function PrismBeam({
  active = true,
  reverse = false,
  thickness = 2,
  glow = false,
  spectrum = "var(--color-info),var(--color-brand),var(--color-warning)",
  className,
  children,
  ...props
}: PrismBeamProps) {
  const reduced = useHydrationSafeReducedMotion();
  const rim = useRef<HTMLDivElement>(null);
  const visible = useLoopInView(rim);
  const run = active && visible && !reduced;
  const light = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden rounded-[inherit] [container-type:size]"
      style={{
        mask: "linear-gradient(currentColor 0 0) content-box, linear-gradient(currentColor 0 0)",
        maskComposite: "exclude",
        padding: Number.isFinite(thickness)
          ? Math.min(8, Math.max(1, thickness))
          : 2,
      }}
    >
      <motion.div
        className="absolute size-[150cqmax] bg-border"
        style={{
          backgroundImage: `conic-gradient(from 25deg, transparent 3%, ${spectrum}, transparent 48%, transparent 53%, ${spectrum}, transparent 98%)`,
        }}
        initial={false}
        animate={{ rotate: run ? [0, reverse ? -360 : 360] : 0 }}
        transition={
          run
            ? {
                duration: 1,
                ease: EASE_LINEAR,
                repeat: Number.POSITIVE_INFINITY,
              }
            : DURATION_INSTANT
        }
      />
    </div>
  );
  return (
    <div {...props} className={cn("relative isolate rounded-xl", className)}>
      {glow ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] blur-md brightness-125"
        >
          {light}
        </div>
      ) : null}
      <div
        ref={rim}
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
      >
        {light}
      </div>
      {children}
    </div>
  );
}
