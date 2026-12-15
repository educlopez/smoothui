"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

export interface ScaleDownFadeProps {
  children: string;
  className?: string;
  /** Delay before the animation starts, in milliseconds. */
  delay?: number;
  /** Animate only once the text scrolls into view. */
  triggerOnView?: boolean;
}

const DURATION_S = 0.52;
const MS = 1000;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * ScaleDownFade — subtle settle-in where the text enters slightly
 * scaled up and drifts down to its natural size. The whole text animates as
 * a single element. From the animate-text catalog (`scale-down-fade`).
 * Safe default for product UIs where copy should feel polished but not animated.
 */
export default function ScaleDownFade({
  children,
  className = "",
  delay = 0,
  triggerOnView = false,
}: ScaleDownFadeProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  const play = (!triggerOnView || inView) && !shouldReduceMotion;

  return (
    <span className={className} ref={ref} style={{ display: "inline-block" }}>
      <motion.span
        key={shouldReduceMotion ? "static" : "motion"}
        animate={play ? { opacity: 1, scale: 1, y: 0 } : undefined}
        aria-label={children}
        initial={
          shouldReduceMotion
            ? { opacity: 1 }
            : { opacity: 0, scale: 1.04, y: 8 }
        }
        style={{ display: "inline-block" }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : {
                delay: delay / MS,
                duration: DURATION_S,
                ease: EASE,
              }
        }
      >
        {children}
      </motion.span>
    </span>
  );
}
