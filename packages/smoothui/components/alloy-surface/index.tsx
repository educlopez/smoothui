"use client";
import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { SPRING_SNAPPY } from "../../lib/animation";
export type AlloySurfaceProps = ComponentPropsWithRef<"div"> & {
  finish?: "silver" | "titanium" | "rose";
};
const accents = {
  rose: "var(--color-brand)",
  silver: "var(--color-smooth-600)",
  titanium: "var(--color-info)",
};
export default function AlloySurface({
  className,
  children,
  finish = "silver",
  onPointerMove,
  onPointerLeave,
  ...props
}: AlloySurfaceProps) {
  const reduced = useReducedMotion();
  const offset = useMotionValue(0);
  const x = useSpring(offset, SPRING_SNAPPY);
  return (
    <div
      {...props}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (
          reduced ||
          !window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        offset.set(event.clientX - rect.left - rect.width / 2);
      }}
      onPointerLeave={(event) => {
        offset.set(0);
        onPointerLeave?.(event);
      }}
      className={cn(
        "relative isolate overflow-hidden bg-smooth-200",
        className,
      )}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-full inset-y-0 -z-10"
        style={{
          background: `repeating-linear-gradient(0deg,transparent 0 2px,var(--color-smooth-500) 3px),linear-gradient(115deg,var(--color-smooth-300) 30%,${accents[finish]} 39%,var(--color-smooth-50) 48%,var(--color-smooth-600) 54%,var(--color-smooth-100) 61%,${accents[finish]} 70%)`,
          x: reduced ? 0 : x,
        }}
      />
      {children}
    </div>
  );
}
