"use client";

import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

type HoldButtonAttributes = Omit<
  ComponentPropsWithRef<"button">,
  | "onClick"
  | "onKeyDown"
  | "onKeyUp"
  | "onPointerDown"
  | "onPointerMove"
  | "onPointerCancel"
  | "onPointerUp"
  | "onLostPointerCapture"
  | "onBlur"
  | "type"
>;

export type HoldRingButtonProps = HoldButtonAttributes & {
  countDown?: boolean;
  durationMs?: number;
  icon: ReactNode;
  onHoldComplete: () => void;
  tone?: "primary" | "secondary";
};

type Trigger = { key: string } | { pointerId: number };

export default function HoldRingButton({
  children,
  className,
  countDown = false,
  disabled,
  durationMs = 820,
  icon,
  onHoldComplete,
  tone = "primary",
  ...props
}: HoldRingButtonProps) {
  const reduced = useReducedMotion();
  const ring = useMotionValue(countDown ? 1 : 0);
  const ringOpacity = useTransform(ring, [0, 0.015], [0, 1]);
  const [pressed, setPressed] = useState(false);
  const trigger = useRef<Trigger | null>(null);
  const frame = useRef(0);

  function cancel() {
    cancelAnimationFrame(frame.current);
    trigger.current = null;
    setPressed(false);
    ring.set(countDown ? 1 : 0);
  }

  useEffect(() => {
    const stop = () => {
      cancelAnimationFrame(frame.current);
      trigger.current = null;
      setPressed(false);
      ring.set(countDown ? 1 : 0);
    };
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("blur", stop);
      cancelAnimationFrame(frame.current);
      trigger.current = null;
    };
  }, [ring, countDown]);

  useEffect(() => {
    if (disabled) {
      cancelAnimationFrame(frame.current);
      trigger.current = null;
      setPressed(false);
      ring.set(countDown ? 1 : 0);
    }
  }, [disabled, ring, countDown]);

  function begin(next: Trigger) {
    if (trigger.current || disabled) {
      return;
    }
    const start = performance.now();
    const duration = Math.max(100, durationMs);
    trigger.current = next;
    setPressed(true);
    function tick(now: number) {
      const elapsed = Math.min(1, (now - start) / duration);
      if (!reduced) {
        ring.set(countDown ? 1 - elapsed : elapsed);
      }
      if (elapsed < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        cancel();
        onHoldComplete();
      }
    }
    frame.current = requestAnimationFrame(tick);
  }

  return (
    <button
      {...props}
      className={cn(
        "focus-ring state-transition inline-flex min-h-(--sui-control) touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-full pr-3 pl-1.5 font-medium text-sm outline-none disabled:opacity-50",
        tone === "primary"
          ? "bg-foreground/65 text-background data-[holding=true]:bg-foreground"
          : "bg-primary text-primary-foreground data-[holding=true]:bg-foreground/20",
        className,
      )}
      data-holding={pressed}
      disabled={disabled}
      onBlur={cancel}
      onContextMenu={(event) => {
        if (trigger.current) {
          event.preventDefault();
        }
        props.onContextMenu?.(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          cancel();
          return;
        }
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (!event.repeat) {
            begin({ key: event.key });
          }
        }
      }}
      onKeyUp={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (
            trigger.current &&
            "key" in trigger.current &&
            trigger.current.key === event.key
          ) {
            cancel();
          }
        }
      }}
      onLostPointerCapture={cancel}
      onPointerCancel={cancel}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary || trigger.current) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        begin({ pointerId: event.pointerId });
      }}
      onPointerMove={(event) => {
        if (
          !(
            trigger.current &&
            "pointerId" in trigger.current &&
            trigger.current.pointerId === event.pointerId
          )
        ) {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          cancel();
        }
      }}
      onPointerUp={cancel}
      type="button"
    >
      <span
        aria-hidden="true"
        className="relative grid size-8 shrink-0 place-items-center [&>svg:not(:first-child)]:size-3.5"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full -rotate-90"
          fill="none"
          viewBox="0 0 32 32"
        >
          <circle
            className="opacity-20"
            cx="16"
            cy="16"
            r="13.5"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <motion.circle
            cx="16"
            cy="16"
            r="13.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeOpacity={pressed ? 1 : 0.55}
            strokeWidth="1.7"
            style={{ opacity: ringOpacity, pathLength: ring }}
          />
        </svg>
        {icon}
      </span>
      {children}
    </button>
  );
}
