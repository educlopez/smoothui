"use client";

import {
  Arrow as PopoverArrow,
  Content as PopoverContent,
  Portal as PopoverPortal,
  Root as PopoverRoot,
  Trigger as PopoverTrigger,
} from "@radix-ui/react-popover";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { Clock, ExternalLink, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import Badge from "../badge";

// A literal asChild attribute is rewritten to render by the shadcn Base installer.
const slotProps = { asChild: true };

export interface RichTooltipProps {
  actionHref?: string;
  actionLabel?: string;
  align?: "start" | "center" | "end";
  className?: string;
  description?: string;
  href?: string;
  icon?: React.ReactNode;
  meta?: string;
  onActionClick?: () => void;
  /** An optional screenshot or image, supplied by the caller. */
  preview?: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  title: string;
  trigger: React.ReactNode;
}

export function YouTubeIcon({
  className = "h-4 w-4 fill-red-600",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-label="YouTube"
      className={className}
      focusable="false"
      height="16"
      role="img"
      viewBox="0 0 16 16"
      width="16"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.01 2.01 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.01 2.01 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31 31 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.01 2.01 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A100 100 0 0 1 7.858 2zM6.4 5.209v4.818l4.157-2.408z" />
    </svg>
  );
}

export default function RichTooltip({
  trigger,
  title,
  description,
  icon,
  href,
  actionLabel,
  actionHref,
  onActionClick,
  preview,
  meta,
  className = "",
  side = "top",
  align = "center",
}: RichTooltipProps) {
  const shouldReduceMotion = useReducedMotion();
  const Title = (
    <div className="flex items-center gap-2 font-medium text-sm">
      {icon ?? (preview ? null : <YouTubeIcon />)}
      {href ? (
        <a
          className="focus-ring inline-flex items-center gap-1 rounded-sm outline-none hover:underline"
          href={href}
          rel="noopener noreferrer"
          target="_blank"
        >
          <span>{title}</span>
          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 opacity-70" />
        </a>
      ) : (
        <span>{title}</span>
      )}
    </div>
  );

  const renderAction = () => {
    if (!actionLabel) {
      return null;
    }

    const actionClassName = "bg-primary text-primary-foreground hover:bg-muted";

    if (actionHref) {
      return (
        <SmoothButton
          {...slotProps}
          className={actionClassName}
          shape="pill"
          size="xs"
          variant="solid"
        >
          <a href={actionHref} rel="noopener noreferrer" target="_blank">
            <Play className="h-3.5 w-3.5" /> {actionLabel}
          </a>
        </SmoothButton>
      );
    }

    return (
      <SmoothButton
        className={actionClassName}
        onClick={onActionClick}
        shape="pill"
        size="xs"
        type="button"
        variant="solid"
      >
        <Play className="h-3.5 w-3.5" /> {actionLabel}
      </SmoothButton>
    );
  };

  const Action = renderAction();

  return (
    <PopoverRoot>
      <PopoverTrigger {...slotProps}>{trigger}</PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          align={align}
          {...slotProps}
          className={cn("z-50", className)}
          side={side}
          sideOffset={8}
        >
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }
            }
            className="overlay-surface relative max-w-[min(22rem,var(--radix-popover-content-available-width))] rounded-(--sui-panel-radius) border border-border bg-popover px-4 py-3 text-popover-foreground"
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { filter: "blur(8px)", opacity: 0, scale: 0.95, y: 5 }
            }
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { filter: "blur(8px)", opacity: 0, scale: 0.95, y: 5 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    damping: 30,
                    duration: 0.2,
                    stiffness: 500,
                    type: "spring" as const,
                  }
            }
          >
            {preview ? (
              <div className="mb-3 aspect-[8/5] w-[min(16rem,calc(100vw-4rem))] max-w-full overflow-hidden rounded-lg bg-muted [&>*]:size-full [&>img]:object-cover [&>img]:object-top">
                {preview}
              </div>
            ) : null}
            {Title}
            {description ? (
              <p className="mt-3 max-w-xs text-pretty text-base text-muted-foreground leading-relaxed">
                {description}
              </p>
            ) : null}
            {meta || Action ? (
              <div className="mt-4 flex items-center justify-between gap-3">
                {meta ? (
                  <Badge variant="secondary">
                    <Clock aria-hidden="true" /> {meta}
                  </Badge>
                ) : (
                  <span />
                )}
                {Action}
              </div>
            ) : null}

            {/* Tail */}
            <PopoverArrow className="fill-black" />
          </motion.div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  );
}
