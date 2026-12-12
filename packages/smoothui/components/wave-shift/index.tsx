"use client";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";
export type WaveShiftProps = ComponentPropsWithRef<"div"> & {
  scene: string | number;
  direction?: "up" | "right" | "center";
  origin?: number;
};
export default function WaveShift({
  scene,
  direction = "up",
  origin = 50,
  children,
  className,
  ...props
}: WaveShiftProps) {
  const reduced = useReducedMotion();
  const pivot = Number.isFinite(origin)
    ? Math.max(0, Math.min(100, origin))
    : 50;
  // Reveal the incoming scene over the previous one, never over a colour layer.
  function mask(progress: number) {
    if (direction === "center") {
      return `circle(${progress * 145}% at ${pivot}% ${pivot}%)`;
    }
    const right = direction === "right";
    const edge = Array.from({ length: 49 }, (_, i) => {
      const u = i / 48;
      const distance = Math.abs(u - pivot / 100);
      const bend =
        Math.sin(progress * Math.PI) *
        (0.18 * Math.cos(distance * 4.5 - progress * 2) - 0.055 * distance);
      const pos = 100 * (progress + bend);
      return right ? `${pos}% ${u * 100}%` : `${u * 100}% ${100 - pos}%`;
    });
    return `polygon(${right ? "0% 0%" : "0% 100%"},${edge.join(",")},${right ? "0% 100%" : "100% 100%"})`;
  }
  const masks = Array.from({ length: 13 }, (_, i) => mask(i / 12));
  return (
    <div
      {...props}
      className={cn("relative isolate grid overflow-hidden", className)}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={scene}
          className="relative col-start-1 row-start-1"
          initial={reduced ? false : { clipPath: masks[0] }}
          animate={{ clipPath: reduced ? "none" : masks, zIndex: 1 }}
          exit={{
            clipPath: mask(1),
            opacity: 0,
            pointerEvents: "none",
            transition: {
              duration: 0,
              opacity: { delay: reduced ? 0 : DURATION.complex, duration: 0 },
            },
            zIndex: 0,
          }}
          transition={
            reduced
              ? DURATION_INSTANT
              : {
                  duration: DURATION.complex,
                  ease: EASE_IN_OUT,
                  zIndex: { duration: 0 },
                }
          }
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
