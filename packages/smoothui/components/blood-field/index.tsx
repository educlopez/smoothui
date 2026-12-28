"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import { DURATION, DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import { type BloodPainter, useBloodOverlay } from "../../lib/blood-overlay";

const SIDE = 24;
const ABOVE = 24;
const BELOW = 120;
// Kept to the sides, clear of whatever is centred below.
const RUNS = [0.05, 0.17, 0.29, 0.8, 0.94];

export type BloodFieldProps = ComponentPropsWithRef<"input"> & {
  /** The problem with the value. The field bleeds while this is set. */
  error?: string;
  label: ReactNode;
};

export default function BloodField({
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  className,
  error,
  id,
  label,
  ...props
}: BloodFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-error`;
  const wound = useMotionValue(0);
  const reduced = useReducedMotion();
  const pending = useRef(false);
  const wounded = Boolean(error);

  const painter = useCallback<BloodPainter>(
    ({ bar, drip, height, width }) => {
      const open = wound.get();
      const edge = height - BELOW - 2;
      const middle = width / 2;
      const reach = (width / 2 - SIDE - 8) * open;
      if (open > 0.02) {
        bar(
          middle - reach,
          edge,
          middle + reach,
          edge,
          4.2 * Math.min(1, open * 3),
        );
      }
      if (pending.current && open > 0.9) {
        pending.current = false;
        for (const [index, at] of RUNS.entries()) {
          drip(SIDE + (width - SIDE * 2) * at, edge, index % 2 ? 1.5 : 0.9);
        }
      }
      return wound.isAnimating();
    },
    [wound],
  );
  const { canvas, ready, wake } = useBloodOverlay(painter, {
    body: 0.4,
    linger: 5,
  });
  useMotionValueEvent(wound, "change", wake);
  useEffect(() => {
    pending.current = wounded;
    if (wound.get() === Number(wounded)) {
      return;
    }
    const controls = animate(
      wound,
      Number(wounded),
      reduced
        ? DURATION_INSTANT
        : { duration: DURATION.complex, ease: EASE_OUT },
    );
    return () => controls.stop();
  }, [reduced, wound, wounded]);

  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
        <label className="font-medium text-foreground" htmlFor={inputId}>
          {label}
        </label>
        <span
          className="text-right text-destructive-ink"
          id={errorId}
          role="alert"
        >
          {error}
        </span>
      </div>
      <div className="relative isolate">
        <input
          {...props}
          aria-describedby={
            [describedBy, error && errorId].filter(Boolean).join(" ") ||
            undefined
          }
          aria-invalid={wounded || invalid}
          className={cn(
            "focus-ring state-transition h-11 w-full rounded-lg border border-input bg-card px-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm",
            wounded && !ready && "border-destructive",
            className,
          )}
          id={inputId}
        />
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
