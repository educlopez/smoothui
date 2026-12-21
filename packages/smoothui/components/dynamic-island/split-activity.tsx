"use client";

import { cn } from "@repo/smoothui-utils";
import { AlertCircle, Check, ChevronRight, LoaderCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { EASE_OUT } from "../../lib/animation";

export interface SplitActivityProps {
  className?: string;
  onConfirm?: () => void | Promise<void>;
}
type State = "idle" | "confirm" | "running" | "complete";

const labels = {
  complete: "All done",
  confirm: "Review handoff",
  idle: "Start review",
  running: "Working",
};

export function SplitActivity({ className, onConfirm }: SplitActivityProps) {
  const [phase, setPhase] = useState<State>("idle");
  const reduced = useReducedMotion();
  const id = useId();
  const operation = useRef(0);
  const split = phase !== "idle";
  const badgeSurface = useRef<HTMLSpanElement>(null);
  const pillSurface = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  useLayoutEffect(() => {
    let frame = 0;
    const from = progress.current;
    const target = Number(split);
    let previous = performance.now();
    let elapsed = 0;
    const paint = (value: number) => {
      progress.current = value;
      if (badgeSurface.current) {
        badgeSurface.current.style.transform = `translateX(${27 * (1 - value)}px)`;
      }
      if (pillSurface.current) {
        pillSurface.current.style.transform = `scaleX(${1 - value * 0.247})`;
      }
    };
    if (reduced) {
      paint(target);
      return;
    }
    const step = (now: number) => {
      elapsed += Math.max(0, Math.min(35, now - previous));
      previous = now;
      const t = Math.min(1, elapsed / 560);
      paint(from + (target - from) * (t * t * (3 - 2 * t)));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduced, split]);
  const reset = () => {
    operation.current += 1;
    setPhase("idle");
  };
  async function activate() {
    if (phase === "idle") {
      setPhase("confirm");
      return;
    }
    if (phase === "complete") {
      reset();
      return;
    }
    if (phase !== "confirm") {
      return;
    }
    const run = ++operation.current;
    setPhase("running");
    try {
      await onConfirm?.();
      if (run === operation.current) {
        setPhase("complete");
      }
    } catch {
      if (run === operation.current) {
        setPhase("confirm");
      }
    }
  }

  const reveal = {
    delay: reduced || !split ? 0 : 0.12,
    duration: reduced ? 0 : 0.19,
    ease: EASE_OUT,
  };

  return (
    <div
      className={cn(
        "overlay-surface relative h-12 w-72 max-w-[91%] rounded-full shadow-none",
        className,
      )}
      data-split-activity={phase}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <filter
            colorInterpolationFilters="sRGB"
            height="320%"
            id={id}
            width="150%"
            x="-25%"
            y="-110%"
          >
            <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="7" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              result="goo"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
            />
            <feMerge>
              <feMergeNode in="goo" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ filter: reduced ? undefined : `url(#${id})` }}
      >
        <span
          className="absolute inset-y-0 left-0 aspect-square rounded-full bg-popover"
          data-split-badge=""
          data-split-surface=""
          ref={badgeSurface}
          style={{ transform: "translateX(27px)" }}
        />
        <span
          className="absolute inset-0 origin-right rounded-full bg-popover"
          data-split-pill=""
          data-split-surface=""
          ref={pillSurface}
        />
      </div>
      <button
        aria-busy={phase === "running"}
        aria-disabled={phase === "running"}
        aria-label={labels[phase]}
        className="focus-ring relative block size-full rounded-full text-popover-foreground outline-none"
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            reset();
          }
        }}
        type="button"
      >
        <motion.span
          animate={{ opacity: split ? 1 : 0, x: split || reduced ? 0 : 14 }}
          aria-hidden="true"
          className={cn(
            "absolute top-1 left-1 grid size-10 place-items-center rounded-full bg-brand text-on-brand",
            phase === "complete" && "bg-success text-success-foreground",
          )}
          initial={false}
          transition={reveal}
        >
          {phase === "complete" ? (
            <Check size={17} />
          ) : (
            <AlertCircle size={17} />
          )}
        </motion.span>
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 flex min-w-0 items-center gap-1 overflow-hidden pr-2",
            split ? "left-[24.7%] pl-3" : "left-0 justify-center pl-2",
          )}
          data-split-content=""
        >
          <span className={cn("min-w-0 truncate text-sm", split && "flex-1")}>
            {labels[phase]}
          </span>
          {split ? (
            <motion.span
              animate={{ opacity: 1 }}
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full",
                phase === "confirm" &&
                  "bg-brand/22 text-brand-ink ring-1 ring-brand/45",
              )}
              initial={{ opacity: 0 }}
              transition={reveal}
            >
              {phase === "running" ? (
                <LoaderCircle className="motion-safe:animate-spin" size={16} />
              ) : (
                <ChevronRight size={16} />
              )}
            </motion.span>
          ) : null}
        </span>
      </button>
    </div>
  );
}
