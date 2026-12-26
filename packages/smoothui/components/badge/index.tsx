"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentProps, type ReactNode, useRef } from "react";
import {
  EASE_OUT,
  LOOP_CLASS,
  LOOP_REPEAT_DELAY,
  loopTransition,
  useLoopInView,
} from "../../lib/animation";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "destructive"
  | "success"
  | "warning";

export type BadgeSize = "sm" | "md" | "control";

export interface BadgeProps extends Omit<ComponentProps<"span">, "children"> {
  /** Optional leading icon or indicator */
  children?: ReactNode;
  /** Visual size */
  size?: BadgeSize;
  /** Color / emphasis treatment */
  variant?: BadgeVariant;
}

export type StatusDotStatus = "online" | "offline" | "busy" | "away";

export type StatusDotSize = "sm" | "md" | "lg";

export interface StatusDotProps {
  /** Optional CSS class names */
  className?: string;
  /** Pulse animation for live presence (honors reduced motion) */
  pulse?: boolean;
  /** Dot diameter */
  size?: StatusDotSize;
  /** Presence / health state */
  status?: StatusDotStatus;
}

const BADGE_VARIANT: Record<BadgeVariant, string> = {
  default: "border-transparent bg-primary text-primary-foreground",
  destructive: "border-transparent bg-destructive text-destructive-fg",
  outline: "border-input bg-transparent text-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  success: "border-transparent bg-success/10 text-green-ink",
  warning: "border-transparent bg-warning/10 text-amber-ink",
};

const BADGE_SIZE: Record<BadgeSize, string> = {
  control: "h-(--sui-control) gap-1.5 px-3 text-sm",
  md: "h-(--sui-badge) gap-1 px-2 text-xs",
  sm: "h-(--sui-badge-sm) gap-0.5 px-1.5 text-[10px]",
};

const DOT_SIZE: Record<StatusDotSize, string> = {
  lg: "size-3",
  md: "size-2.5",
  sm: "size-2",
};

const DOT_COLOR: Record<StatusDotStatus, string> = {
  away: "bg-warning",
  busy: "bg-destructive",
  offline: "bg-smooth-600",
  online: "bg-success",
};

/** Also used by interactive tags and motion elements that cannot render a span. */
export function badgeStyles(
  size: BadgeSize = "md",
  variant: BadgeVariant = "default",
) {
  return cn(
    "inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border font-medium leading-none [&_svg]:pointer-events-none [&_svg]:size-3",
    BADGE_SIZE[size],
    BADGE_VARIANT[variant],
  );
}

export default function Badge({
  children,
  className,
  size = "md",
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        badgeStyles(size, variant),
        "ease transition-colors duration-200",
        className,
      )}
      data-slot="badge"
      data-variant={variant}
      {...props}
    >
      {children}
    </span>
  );
}

/**
 * Presence / health indicator. Place near avatars or list rows.
 */
export const StatusDot = ({
  className,
  pulse = false,
  size = "md",
  status = "online",
}: StatusDotProps) => {
  const shouldReduceMotion = useReducedMotion();
  const hostRef = useRef<HTMLSpanElement>(null);
  const inView = useLoopInView(hostRef);
  const showPulse =
    pulse && !shouldReduceMotion && status === "online" && inView;

  return (
    <span
      aria-label={status}
      className={cn(
        "relative inline-flex shrink-0 rounded-full",
        DOT_SIZE[size],
        DOT_COLOR[status],
        className,
      )}
      data-slot="status-dot"
      data-status={status}
      ref={hostRef}
      role="status"
    >
      {showPulse ? (
        <motion.span
          animate={{ opacity: [0.55, 0], scale: [1, 1.85] }}
          aria-hidden
          className={cn(
            "absolute inset-0 rounded-full",
            DOT_COLOR[status],
            LOOP_CLASS,
          )}
          transition={loopTransition(
            { duration: 1.4, ease: EASE_OUT },
            LOOP_REPEAT_DELAY.pulse,
          )}
        />
      ) : null}
    </span>
  );
};
