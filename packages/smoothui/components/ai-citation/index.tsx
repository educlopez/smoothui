"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUpRight, Globe } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { badgeStyles } from "../badge";

const SPRING_DEFAULT = {
  bounce: 0.1,
  duration: 0.25,
  type: "spring" as const,
};
/** Grace period so the pointer can cross the gap between pill and card. */
const CLOSE_DELAY_MS = 120;
const CARD_WIDTH_PX = 288;
const VIEWPORT_GUTTER = 12;

export interface AICitationProps {
  className?: string;
  /** Excerpt or description shown in the card. */
  description?: string;
  /**
   * The source's mark for the card header — a real isotype or an `<img>`.
   *
   * A node rather than a URL so a brand's own SVG can be passed straight in.
   */
  favicon?: ReactNode;
  /** The number or short label shown in the pill. */
  label: string | number;
  title: string;
  url: string;
}

const WWW_PREFIX_REGEX = /^www\./;

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(WWW_PREFIX_REGEX, "");
  } catch {
    return url;
  }
};

/**
 * An inline citation that can be peeked at.
 *
 * The card scales up **from the pill** rather than fading in centred: with a
 * transform origin at the bottom of the marker, the growth points back at what
 * was clicked, so the pointer never loses the thread. It opens on hover and on
 * focus, and closes on Escape — a hover-only preview is unreachable by keyboard
 * and unusable on touch.
 */
const AICitation = ({
  className,
  description,
  favicon,
  label,
  title,
  url,
}: AICitationProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const cardId = `${useId()}-card`;
  const marker = useRef<HTMLSpanElement>(null);
  const [offset, setOffset] = useState(0);

  // Measure before mounting. Safari can retain the scrollable width of the
  // first frame if an edge citation is centered and only then shifted in.
  const alignCard = useCallback(() => {
    const anchor = marker.current;
    if (!anchor) {
      return;
    }
    const { left, width } = anchor.getBoundingClientRect();
    const center = left + width / 2;
    const viewport = document.documentElement.clientWidth;
    const inset = Math.min(viewport / 2, CARD_WIDTH_PX / 2 + VIEWPORT_GUTTER);
    setOffset(Math.min(viewport - inset, Math.max(inset, center)) - center);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    window.addEventListener("resize", alignCard);
    return () => window.removeEventListener("resize", alignCard);
  }, [alignCard, isOpen]);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const close = useCallback(() => {
    cancelClose();
    setIsOpen(false);
  }, [cancelClose]);

  const open = () => {
    cancelClose();
    alignCard();
    setIsOpen(true);
  };

  const scheduleClose = () => {
    if (marker.current?.matches(":focus-within")) {
      return;
    }
    cancelClose();
    closeTimeoutRef.current = setTimeout(close, CLOSE_DELAY_MS);
  };

  useEffect(() => cancelClose, [cancelClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [close, isOpen]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the wrapper only tracks hover and focus to reveal a preview of the link it contains; the link itself is the interactive element and works without it
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: same — progressive disclosure around a real anchor, not an interactive span
    <span
      className={cn("relative inline-block align-super", className)}
      onBlur={close}
      onFocus={open}
      onMouseEnter={open}
      onMouseLeave={scheduleClose}
      ref={marker}
    >
      <a
        aria-describedby={isOpen ? cardId : undefined}
        aria-label={`${label}: ${title}`}
        className={cn(
          badgeStyles("sm"),
          "focus-ring state-transition pointer-coarse:after:-translate-1/2 relative min-w-(--sui-badge-sm) no-underline outline-none pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-(--sui-control) hover:bg-muted",
        )}
        href={url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {label}
      </a>

      {/* Contain only the popup layer. Containing the inline marker changes
          its baseline, but Safari otherwise keeps stale width after reflow. */}
      <span className="pointer-events-none absolute inset-0 z-50 contain-layout">
        <AnimatePresence>
          {isOpen ? (
            <motion.span
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="overlay-surface pointer-events-auto absolute bottom-full mb-1.5 block rounded-(--sui-panel-radius) border border-border bg-popover p-3 text-left align-baseline text-popover-foreground"
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.94, y: 4 }
              }
              id={cardId}
              initial={
                shouldReduceMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 0, scale: 0.94, y: 4 }
              }
              style={{
                left: `calc(50% + ${offset}px)`,
                maxWidth: `calc(100vw - ${VIEWPORT_GUTTER * 2}px)`,
                transformOrigin: `calc(50% - ${offset}px) bottom`,
                translateX: "-50%",
                width: CARD_WIDTH_PX,
              }}
              transition={shouldReduceMotion ? { duration: 0 } : SPRING_DEFAULT}
            >
              <span className="mb-1 flex items-center gap-1.5">
                <span className="flex size-3.5 shrink-0 items-center justify-center overflow-hidden rounded-sm text-muted-foreground *:size-full *:fill-foreground *:object-cover">
                  {favicon ?? <Globe aria-hidden="true" size={11} />}
                </span>
                <span className="truncate text-muted-foreground text-xs">
                  {hostOf(url)}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="ml-auto text-muted-foreground"
                  size={12}
                />
              </span>

              <span
                aria-hidden="true"
                className="block font-medium text-foreground text-sm leading-snug"
              >
                {title}
              </span>

              {description ? (
                <span className="mt-1 block text-muted-foreground text-xs leading-relaxed">
                  {description}
                </span>
              ) : null}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </span>
  );
};

export default AICitation;
