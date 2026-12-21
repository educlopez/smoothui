"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export type HoverExpandOrientation = "horizontal" | "vertical";

export interface HoverExpandItem {
  alt?: string;
  description?: string;
  id: string;
  image?: string;
  title: string;
}

export interface HoverExpandProps {
  activeIndex?: number;
  className?: string;
  collapsedFlex?: number;
  expandedFlex?: number;
  items: HoverExpandItem[];
  onActiveIndexChange?: (index: number) => void;
  orientation?: HoverExpandOrientation;
  showLabelsWhenCollapsed?: boolean;
}

const DEFAULT_EXPANDED_FLEX = 4;
const DEFAULT_COLLAPSED_FLEX = 1;

const HoverExpand = ({
  items,
  orientation = "horizontal",
  activeIndex: activeIndexProp,
  onActiveIndexChange,
  expandedFlex = DEFAULT_EXPANDED_FLEX,
  collapsedFlex = DEFAULT_COLLAPSED_FLEX,
  showLabelsWhenCollapsed = true,
  className,
}: HoverExpandProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [internalActive, setInternalActive] = useState(0);
  const activeIndex = Math.max(
    0,
    Math.min(items.length - 1, activeIndexProp ?? internalActive),
  );
  const [isHoverDevice, setIsHoverDevice] = useState(false);
  const panelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isHorizontal = orientation === "horizontal";

  useEffect(() => {
    const mediaQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    setIsHoverDevice(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setIsHoverDevice(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const setActive = (index: number) => {
    if (index === activeIndex || !items[index]) {
      return;
    }
    setInternalActive(index);
    onActiveIndexChange?.(index);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const horizontalNext = isRtl ? "ArrowLeft" : "ArrowRight";
    const horizontalPrev = isRtl ? "ArrowRight" : "ArrowLeft";
    const nextKey = isHorizontal ? horizontalNext : "ArrowDown";
    const prevKey = isHorizontal ? horizontalPrev : "ArrowUp";
    let next: number;
    switch (event.key) {
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      case nextKey:
        next = (index + 1) % items.length;
        break;
      case prevKey:
        next = (index + items.length - 1) % items.length;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next === index) {
      setActive(next);
    } else {
      panelRefs.current[next]?.focus();
    }
  };

  return (
    <fieldset
      aria-label="Expandable image panels"
      className={cn(
        "flex w-full min-w-0 gap-2",
        isHorizontal ? "h-[360px] flex-row" : "h-[520px] flex-col",
        className,
      )}
    >
      {items.map((item, index) => {
        const isActive = index === activeIndex;

        return (
          <motion.button
            animate={{ flexGrow: isActive ? expandedFlex : collapsedFlex }}
            aria-label={item.title}
            aria-pressed={isActive}
            className="focus-ring relative min-h-0 min-w-0 flex-1 cursor-pointer overflow-hidden rounded-2xl border border-border bg-muted text-left outline-none focus-visible:ring-inset"
            initial={false}
            key={item.id}
            onClick={() => setActive(index)}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) {
                setActive(index);
              }
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            onMouseEnter={() => {
              if (isHoverDevice) {
                setActive(index);
              }
            }}
            ref={(el) => {
              panelRefs.current[index] = el;
            }}
            style={{ flexBasis: 0 }}
            transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT}
            type="button"
          >
            {item.image ? (
              <img
                alt={item.alt ?? item.title}
                className="absolute inset-0 h-full w-full object-cover"
                draggable={false}
                src={item.image}
              />
            ) : null}
            {item.image ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-transparent"
              />
            ) : null}
            {showLabelsWhenCollapsed ? (
              <motion.span
                animate={{ opacity: isActive ? 0 : 1 }}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap font-medium text-xs",
                  item.image ? "text-white" : "text-foreground",
                  isHorizontal && "rotate-180 [writing-mode:vertical-rl]",
                )}
                initial={false}
                transition={
                  shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT
                }
              >
                {item.title}
              </motion.span>
            ) : null}
            <motion.span
              animate={{
                opacity: isActive ? 1 : 0,
                y: shouldReduceMotion || isActive ? 0 : 5,
              }}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 flex min-w-0 flex-col gap-1 p-3 sm:p-4",
                item.image ? "text-white" : "text-foreground",
              )}
              initial={false}
              transition={
                shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT
              }
            >
              <span className="truncate font-semibold text-sm">
                {item.title}
              </span>
              {item.description ? (
                <span className="line-clamp-2 text-xs opacity-85">
                  {item.description}
                </span>
              ) : null}
            </motion.span>
          </motion.button>
        );
      })}
    </fieldset>
  );
};

export default HoverExpand;
