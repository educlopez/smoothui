"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

export interface PerCharacterRiseProps {
  children: string;
  className?: string;
  /** Delay before the animation starts, in milliseconds. */
  delay?: number;
  /** Per-character stagger, in milliseconds. */
  stagger?: number;
  /** Animate only once the text scrolls into view. */
  triggerOnView?: boolean;
}

const DURATION_S = 0.7;
const MS = 1000;
const TEXT_RUN = /\S+|\s+/gu;
// Apple's clean tvOS-style ease-out.
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * PerCharacterRise — letters slide up from below with no blur, crisp and
 * deliberate. Apple's clean tvOS-style reveal. From the animate-text catalog
 * (`per-character-rise`). Best on 40px+ headlines.
 */
export default function PerCharacterRise({
  children,
  className = "",
  delay = 0,
  stagger = 24,
  triggerOnView = false,
}: PerCharacterRiseProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  const play = (!triggerOnView || inView) && !shouldReduceMotion;
  const runs = Array.from(children.matchAll(TEXT_RUN));

  return (
    <span className={className} ref={ref}>
      <span className="sr-only">{children}</span>
      {runs.map((run) => (
        <span
          aria-hidden="true"
          className="inline-block max-w-full"
          key={run.index}
        >
          {Array.from(run[0], (char, index) => (
            <motion.span
              animate={play ? { opacity: 1, y: 0 } : undefined}
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 32 }
              }
              // biome-ignore lint/suspicious/noArrayIndexKey: characters have no stable id
              key={`${shouldReduceMotion ? "static" : "motion"}-${index}`}
              style={{ display: "inline-block", whiteSpace: "pre" }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : {
                      delay: (delay + (run.index + index) * stagger) / MS,
                      duration: DURATION_S,
                      ease: EASE,
                    }
              }
            >
              {char === " " ? " " : String(char)}
            </motion.span>
          ))}
        </span>
      ))}
    </span>
  );
}
