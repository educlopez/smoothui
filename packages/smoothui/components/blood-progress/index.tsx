"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { DURATION_INSTANT } from "../../lib/animation";
import { type BloodPainter, useBloodOverlay } from "../../lib/blood-overlay";

const SIDE = 24;
const ABOVE = 24;
const BELOW = 132;
const DRIP_EVERY = 0.055;

export type BloodProgressProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  /** Names the bar on screen and for assistive technology. */
  label: string;
  max?: number;
  value: number;
};

export default function BloodProgress({
  className,
  label,
  max = 100,
  value,
  ...props
}: BloodProgressProps) {
  const top = Number.isFinite(max) && max > 0 ? max : 100;
  const current = Number.isFinite(value)
    ? Math.min(top, Math.max(0, value))
    : 0;
  const target = current / top;
  const reduced = useReducedMotion();
  const level = useMotionValue(0);
  const dripped = useRef(0);

  const painter = useCallback<BloodPainter>(
    ({ bar, drip, height, width }) => {
      const share = level.get();
      const tall = height - ABOVE - BELOW;
      const middle = ABOVE + tall / 2;
      const radius = (tall / 2 - 1) * Math.min(1, share * 24);
      const left = SIDE + tall / 2;
      const head = left + (width - SIDE * 2 - tall) * share;
      if (radius > 0.6) {
        bar(left, middle, head, middle, radius);
      }
      // Runs leave the leading edge, so they mark how it got here.
      if (share < dripped.current) {
        dripped.current = share;
      } else if (share - dripped.current > DRIP_EVERY) {
        dripped.current = share;
        drip(head - 6, ABOVE + tall - 4, 0.6 + ((share * 9.7) % 0.8));
      }
      return level.isAnimating();
    },
    [level],
  );
  const { canvas, ready, wake } = useBloodOverlay(painter, {
    body: 0.45,
    linger: 5,
  });
  useMotionValueEvent(level, "change", wake);
  useEffect(() => {
    const controls = animate(
      level,
      target,
      reduced
        ? DURATION_INSTANT
        : { bounce: 0, duration: 1.1, type: "spring" as const },
    );
    return () => controls.stop();
  }, [level, reduced, target]);

  return (
    <div {...props} className={cn("w-full", className)}>
      <div className="mb-2 flex items-baseline justify-between gap-4 text-foreground text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {Math.round(target * 100)}%
        </span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={top}
        aria-valuemin={0}
        aria-valuenow={current}
        className="relative isolate h-5 rounded-full bg-foreground/10"
        role="progressbar"
      >
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 overflow-hidden rounded-[inherit]",
            ready && "invisible",
          )}
        >
          <motion.div
            className="size-full origin-left bg-destructive"
            style={{ scaleX: level }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{ bottom: -BELOW, left: -SIDE, right: -SIDE, top: -ABOVE }}
        >
          <canvas ref={canvas} className="absolute inset-0 size-full" />
        </div>
      </div>
    </div>
  );
}
