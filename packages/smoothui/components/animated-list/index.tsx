"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

const DEFAULT_MAX_VISIBLE = 5;
const DEFAULT_STAGGER = 0.05;
const DEFAULT_FEED_INTERVAL = 2000;
const MAX_STAGGER_DELAY = 0.3;
const RECEDE_OPACITY_STEP = 0.18;
const RECEDE_SCALE_STEP = 0.05;
const MIN_RECEDE_OPACITY = 0.35;
const MIN_RECEDE_SCALE = 0.85;
const ENTER_OFFSET = 14;
const SPRING_TRANSITION = {
  bounce: 0.1,
  duration: 0.25,
  type: "spring" as const,
};

export interface AnimatedListItem {
  content: ReactNode;
  id: string;
}

export type AnimatedListDirection = "up" | "down";

export interface AnimatedListProps {
  className?: string;
  direction?: AnimatedListDirection;
  feed?: boolean;
  feedInterval?: number;
  /** Number of items already present before the feed starts. */
  initialVisible?: number;
  items: AnimatedListItem[];
  maxVisible?: number;
  onItemClick?: (id: string) => void;
  pauseOnHover?: boolean;
  stagger?: number;
}

const AnimatedList = ({
  items,
  direction = "down",
  maxVisible = DEFAULT_MAX_VISIBLE,
  stagger = DEFAULT_STAGGER,
  feed = false,
  feedInterval = DEFAULT_FEED_INTERVAL,
  initialVisible = 0,
  pauseOnHover = true,
  onItemClick,
  className,
}: AnimatedListProps) => {
  const shouldReduceMotion = useReducedMotion();
  const firstCount = Number.isFinite(initialVisible)
    ? Math.max(0, Math.floor(initialVisible))
    : 0;
  const [feedCount, setFeedCount] = useState(firstCount);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (feed) {
      setFeedCount(firstCount);
    }
  }, [feed, firstCount]);

  useEffect(() => {
    if (!feed || shouldReduceMotion || isPaused || feedCount >= items.length) {
      return;
    }

    const timer = window.setInterval(() => {
      setFeedCount((count) => Math.min(count + 1, items.length));
    }, feedInterval);

    return () => window.clearInterval(timer);
  }, [
    feed,
    isPaused,
    feedCount,
    items.length,
    feedInterval,
    shouldReduceMotion,
  ]);

  useEffect(() => {
    if (feed && shouldReduceMotion) {
      setFeedCount(items.length);
    }
  }, [feed, items.length, shouldReduceMotion]);

  const activeItems = feed ? items.slice(0, feedCount) : items;
  const visibleItems = activeItems.slice(
    Math.max(0, activeItems.length - maxVisible),
  );
  const orderedItems =
    direction === "down" ? [...visibleItems].reverse() : visibleItems;

  const handleMouseEnter = () => {
    if (pauseOnHover) {
      setIsPaused(true);
    }
  };

  const handleMouseLeave = () => {
    if (pauseOnHover) {
      setIsPaused(false);
    }
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: hovering only pauses the visual feed
    <ul
      aria-live="polite"
      className={cn("flex flex-col gap-2", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {orderedItems.map((item, index) => {
          const recedeOpacity = Math.max(
            MIN_RECEDE_OPACITY,
            1 - index * RECEDE_OPACITY_STEP,
          );
          const recedeScale = Math.max(
            MIN_RECEDE_SCALE,
            1 - index * RECEDE_SCALE_STEP,
          );
          const enterY = direction === "down" ? -ENTER_OFFSET : ENTER_OFFSET;
          const delay = shouldReduceMotion
            ? 0
            : Math.min(index * stagger, MAX_STAGGER_DELAY);

          return (
            <motion.li
              animate={
                shouldReduceMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: recedeOpacity, scale: recedeScale, y: 0 }
              }
              className="list-none"
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.9, y: 0 }
              }
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.95, y: enterY }
              }
              key={item.id}
              layout={!shouldReduceMotion}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { ...SPRING_TRANSITION, delay }
              }
            >
              {onItemClick ? (
                <SmoothButton
                  className="h-auto w-full justify-start rounded-lg text-left font-normal"
                  onClick={() => onItemClick(item.id)}
                  type="button"
                  variant="ghost"
                >
                  {item.content}
                </SmoothButton>
              ) : (
                item.content
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
};

export default AnimatedList;
