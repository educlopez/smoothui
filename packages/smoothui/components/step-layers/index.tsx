"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface StepLayer {
  content: ReactNode;
  id: string;
  label: string;
  mark: ReactNode;
}
export interface StepLayersProps {
  activeIndex: number;
  className?: string;
  steps: readonly StepLayer[];
}

export default function StepLayers({
  steps,
  activeIndex,
  className,
}: StepLayersProps) {
  const reduced = useReducedMotion();
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.37, ease: EASE_OUT };
  return (
    <figure
      className={cn(
        "relative grid min-h-[24rem] w-full max-w-[30rem] items-start justify-items-center pt-14",
        className,
      )}
      data-step-layers=""
    >
      <div
        aria-hidden="true"
        className="relative grid h-48 w-[min(13.5rem,57vw)] place-items-center"
      >
        {steps.slice(0, 4).map((step, index) => {
          const current = index === activeIndex;
          return (
            <motion.div
              key={step.id}
              data-step-layer={step.id}
              initial={false}
              animate={{
                scale: current && !reduced ? 1.025 : 1,
                y: index * 64 - (current && !reduced ? 9 : 0),
              }}
              transition={transition}
              style={{ zIndex: steps.length - index }}
              className="absolute inset-x-0 top-1 aspect-[1.07] [transform-style:preserve-3d]"
            >
              <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(54.7356deg)_rotateZ(45deg)]">
                <div
                  className={cn(
                    "absolute inset-0 rounded-3xl border [transform:translateZ(-7px)]",
                    current
                      ? "border-brand/45 bg-brand/25"
                      : "border-border bg-muted",
                  )}
                />
                <div
                  className={cn(
                    "absolute inset-0 rounded-3xl border [transform:translateZ(-3.5px)]",
                    current
                      ? "border-brand/35 bg-brand/20"
                      : "border-border bg-card",
                  )}
                />
                <div
                  className={cn(
                    "state-transition absolute inset-0 overflow-hidden rounded-3xl border bg-card text-left [transform:translateZ(0)]",
                    current
                      ? "border-brand/45 text-foreground"
                      : "border-border text-muted-foreground",
                  )}
                >
                  <motion.div
                    animate={{ opacity: current ? 1 : 0 }}
                    initial={false}
                    transition={transition}
                    className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand/20 via-brand/10 to-brand/5"
                  />
                  <div className="pointer-events-none absolute inset-px rounded-[inherit] border border-background/45" />
                  <motion.div
                    animate={{ opacity: current ? 1 : 0.42 }}
                    initial={false}
                    transition={transition}
                    className="absolute top-3 left-3 grid size-6 place-items-center rounded-lg border border-border bg-card [&_svg]:size-3.5"
                  >
                    {step.mark}
                  </motion.div>
                  <motion.div
                    animate={{
                      opacity: current ? 1 : 0.18,
                      y: current || reduced ? 0 : 7,
                    }}
                    initial={false}
                    transition={transition}
                    className={cn(
                      "absolute inset-x-0 px-4",
                      index === 0 ? "top-12" : "bottom-5",
                    )}
                  >
                    {step.content}
                  </motion.div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      <figcaption className="sr-only">{steps[activeIndex]?.label}</figcaption>
    </figure>
  );
}
