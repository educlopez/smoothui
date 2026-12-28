"use client";
import { cn } from "@repo/smoothui-utils";
import {
  type AnimationPlaybackControls,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
} from "react";
import { DURATION_INSTANT, EASE_LINEAR, EASE_OUT } from "../../lib/animation";
import { type BloodPainter, useBloodOverlay } from "../../lib/blood-overlay";

// How far the canvas reaches past the button, in pixels.
const SIDE = 104;
const ABOVE = 104;
const BELOW = 176;
/** Where runs open as the blood gets there, and how much each one lets out. */
const RUNS = [
  [0.07, 0.8],
  [0.3, 1.2],
  [0.5, 0.8],
  [0.72, 1.3],
  [0.92, 0.9],
] as const;

export type BloodHoldButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "children" | "type"
> & {
  children: ReactNode;
  /** Seconds the press has to last. */
  holdSeconds?: number;
  /** Read to assistive technology after the label. */
  hint?: string;
  /** Called once per completed hold. Disable the button here to keep it full. */
  onConfirm?: () => void;
};

export default function BloodHoldButton({
  "aria-describedby": describedBy,
  children,
  className,
  disabled,
  hint = "Press and hold to confirm",
  holdSeconds = 1.2,
  onBlur,
  onClick,
  onConfirm,
  onKeyDown,
  onKeyUp,
  onPointerCancel,
  onPointerDown,
  onPointerLeave,
  onPointerUp,
  ...props
}: BloodHoldButtonProps) {
  const hintId = useId();
  const progress = useMotionValue(0);
  const reduced = useReducedMotion();
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const timer = useRef(0);
  const holding = useRef(false);
  const committed = useRef(false);
  const burst = useRef(false);
  const opened = useRef(0);
  const seconds = useRef(holdSeconds);
  const labelClip = useTransform(
    progress,
    // Reduced motion: the fill appears once, when the hold is confirmed.
    (value) =>
      `inset(0 ${(1 - (reduced ? Math.floor(value) : value)) * 100}% 0 0)`,
  );

  const painter = useCallback<BloodPainter>(
    ({ bar, drip, height, surge, width }) => {
      const value = progress.get();
      const tall = height - ABOVE - BELOW;
      const middle = ABOVE + tall / 2;
      const radius = (tall / 2 + 2.5) * Math.min(1, value * 7);
      const left = SIDE + tall / 2;
      const right = width - SIDE - tall / 2;
      const head = left + (right - left) * value;
      if (radius > 1) {
        bar(left, middle, head, middle, radius);
      }
      const run = RUNS[opened.current];
      if (holding.current && run && value > run[0] + 0.06) {
        opened.current += 1;
        drip(left + (right - left) * run[0], ABOVE + tall - 5, run[1]);
      }
      if (burst.current) {
        burst.current = false;
        // The same runs give way. Opening new ones would read as a restart.
        surge(1.7, Math.max(2, seconds.current * 1.5));
      }
      return value > 0 && value < 1;
    },
    [progress],
  );
  const { canvas, ready, wake } = useBloodOverlay(painter, { body: 0.7 });
  useMotionValueEvent(progress, "change", wake);

  const release = useCallback(() => {
    if (!holding.current) {
      return;
    }
    holding.current = false;
    controls.current?.stop();
    controls.current = animate(
      progress,
      0,
      reduced ? DURATION_INSTANT : { duration: 0.3, ease: EASE_OUT },
    );
  }, [progress, reduced]);
  // A button that is disabled once confirmed stays full until it is reset.
  const locked = useRef(disabled);
  const drain = useCallback(() => {
    if (locked.current || !committed.current) {
      return;
    }
    committed.current = false;
    controls.current = animate(
      progress,
      0,
      reduced ? DURATION_INSTANT : { duration: 0.35, ease: EASE_OUT },
    );
  }, [progress, reduced]);
  useEffect(() => {
    const reset = locked.current && !disabled;
    locked.current = disabled;
    if (disabled) {
      release();
    }
    if (reset) {
      drain();
    }
  }, [disabled, drain, release]);
  const press = () => {
    if (disabled || holding.current || committed.current) {
      return;
    }
    holding.current = true;
    opened.current = 0;
    seconds.current = holdSeconds;
    controls.current?.stop();
    controls.current = animate(progress, 1, {
      duration: Math.max(0.2, holdSeconds) * (1 - progress.get()),
      ease: EASE_LINEAR,
      onComplete: () => {
        holding.current = false;
        committed.current = true;
        burst.current = true;
        wake();
        onConfirm?.();
        timer.current = window.setTimeout(drain, 700);
      },
    });
  };
  useEffect(
    () => () => {
      controls.current?.stop();
      window.clearTimeout(timer.current);
    },
    [],
  );

  const isHoldKey = (event: KeyboardEvent) =>
    event.key === " " || event.key === "Enter";
  return (
    <button
      {...props}
      aria-describedby={cn(describedBy, hintId)}
      className={cn(
        "focus-ring state-transition relative isolate inline-flex min-h-11 cursor-pointer touch-none select-none items-center justify-center rounded-full border border-input bg-card px-7 font-medium text-foreground text-sm outline-none disabled:cursor-default",
        className,
      )}
      disabled={disabled}
      onBlur={(event) => {
        onBlur?.(event);
        release();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        // Screen readers and switches send a click with no press behind it.
        // The hold then runs on its own, and a second one calls it off.
        if (event.detail === 0 && !event.defaultPrevented) {
          if (holding.current) {
            release();
          } else {
            press();
          }
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (isHoldKey(event) && !event.defaultPrevented) {
          event.preventDefault();
          if (!event.repeat) {
            press();
          }
        }
      }}
      onKeyUp={(event) => {
        onKeyUp?.(event);
        if (isHoldKey(event)) {
          event.preventDefault();
          release();
        }
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        release();
      }}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event);
        if (event.button === 0 && !event.defaultPrevented) {
          press();
        }
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        release();
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        release();
      }}
      type="button"
    >
      <motion.span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-[inherit] bg-destructive",
          ready && "invisible",
        )}
        style={{ clipPath: labelClip }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute z-10"
        style={{ bottom: -BELOW, left: -SIDE, right: -SIDE, top: -ABOVE }}
      >
        <canvas ref={canvas} className="absolute inset-0 size-full" />
      </span>
      <span className="relative z-20">{children}</span>
      <motion.span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 z-20 inline-flex items-center justify-center px-7",
          ready ? "text-on-brand" : "text-destructive-fg",
        )}
        style={{ clipPath: labelClip }}
      >
        {children}
      </motion.span>
      <span id={hintId} hidden>
        {hint}
      </span>
    </button>
  );
}
