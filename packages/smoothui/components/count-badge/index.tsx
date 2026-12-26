"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export interface CountBadgeProps {
  children?: ReactNode;
  className?: string;
  count?: number;
  /** Optional accessible label for the true count, before it is capped visually. */
  getCountLabel?: (count: number) => string;
  max?: number;
  ping?: boolean;
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  showZero?: boolean;
  status?: "online" | "offline" | "busy" | "away";
  variant?: "dot" | "count" | "status";
}

const statusColors = {
  away: "bg-warning",
  busy: "bg-destructive",
  offline: "bg-muted-foreground",
  online: "bg-success",
};

const positionClasses = {
  "bottom-left": "-bottom-1 -left-1",
  "bottom-right": "-bottom-1 -right-1",
  "top-left": "-top-1 -left-1",
  "top-right": "-top-1 -right-1",
};

const roll = {
  enter: (direction: number) => ({ opacity: 0, y: direction * 10 }),
  exit: (direction: number) => ({ opacity: 0, y: -direction * 10 }),
  rest: { opacity: 1, y: 0 },
};

const AnimatedCount = ({
  display,
  reduce,
  value,
}: {
  display: string;
  reduce: boolean | null;
  value: number;
}) => {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = value;
  }, [value]);

  return (
    <span className="relative overflow-hidden px-px font-semibold tabular-nums leading-none">
      <AnimatePresence custom={direction} initial={false} mode="popLayout">
        <motion.span
          animate="rest"
          className="inline-block"
          custom={direction}
          exit={reduce ? { opacity: 0 } : "exit"}
          initial={reduce ? false : "enter"}
          key={display}
          transition={reduce ? DURATION_INSTANT : SPRING_DEFAULT}
          variants={roll}
        >
          {display}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const CountBadge = ({
  variant = "dot",
  count = 0,
  getCountLabel,
  max = 99,
  status = "online",
  showZero = false,
  ping = false,
  position = "top-right",
  children,
  className,
}: CountBadgeProps) => {
  const shouldReduceMotion = useReducedMotion();
  const value = Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const limit = Number.isFinite(max) ? Math.max(0, Math.trunc(max)) : 99;
  const display = value > limit ? `${limit}+` : value.toString();
  const isVisible = variant !== "count" || value > 0 || showZero;
  let announcement = "New activity";
  if (variant === "count") {
    announcement =
      getCountLabel?.(value) ??
      `${value} ${value === 1 ? "notification" : "notifications"}`;
  } else if (variant === "status") {
    announcement = `Status: ${status}`;
  }

  const getBadgeClasses = () => {
    if (variant === "dot") {
      return "h-2.5 w-2.5";
    }
    if (variant === "status") {
      return "h-3 w-3";
    }
    if (display.length === 1) {
      return "size-(--sui-badge) text-xs";
    }
    if (display.length === 2) {
      return "h-(--sui-badge) min-w-(--sui-badge) px-1 text-xs";
    }
    return "h-(--sui-badge) min-w-6 px-1 text-xs";
  };

  const getBackgroundColor = () => {
    if (variant === "status") {
      return statusColors[status];
    }
    return variant === "count"
      ? "bg-brand/12 text-brand-ink ring-1 ring-brand/25"
      : "bg-brand";
  };

  const badgeElement = (
    <AnimatePresence initial={false} mode="wait">
      {isVisible ? (
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute flex items-center justify-center rounded-full",
            getBackgroundColor(),
            getBadgeClasses(),
            positionClasses[position],
            variant === "status" && "ring-2 ring-background",
            className,
          )}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, scale: 0.95, transition: { duration: 0.15 } }
          }
          initial={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { bounce: 0.1, duration: 0.25, type: "spring" as const }
          }
        >
          {variant === "count" && (
            <AnimatedCount
              display={display}
              reduce={shouldReduceMotion}
              value={value}
            />
          )}

          {ping ? (
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping motion-reduce:hidden",
                getBackgroundColor(),
              )}
            />
          ) : null}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );

  return (
    <span className="relative inline-flex">
      {children ?? <span aria-hidden="true" className="size-4" />}
      {badgeElement}
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </span>
  );
};

export default CountBadge;
