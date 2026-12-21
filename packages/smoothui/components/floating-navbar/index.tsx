"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { type ReactNode, type RefObject, useId, useRef, useState } from "react";

export interface FloatingNavbarItem {
  href?: string;
  icon?: ReactNode;
  id: string;
  label: string;
  onSelect?: () => void;
}

export interface FloatingNavbarProps {
  actions?: ReactNode;
  activeId?: string;
  blur?: boolean;
  className?: string;
  containerRef?: RefObject<HTMLElement | null>;
  hideOnScroll?: boolean;
  items: FloatingNavbarItem[];
  logo?: ReactNode;
  onActiveChange?: (id: string) => void;
  position?: "top" | "bottom";
  scrollThreshold?: number;
}

const DEFAULT_SCROLL_THRESHOLD = 24;
const SHRINK_SCROLL_DISTANCE = 120;
const HIDE_DISTANCE = 16;
const NAV_SPRING = { bounce: 0.1, duration: 0.25, type: "spring" as const };
const HIDE_TRANSITION = {
  duration: 0.25,
  ease: [0.645, 0.045, 0.355, 1] as [number, number, number, number],
};

export default function FloatingNavbar({
  items,
  activeId: controlledActiveId,
  onActiveChange,
  logo,
  actions,
  hideOnScroll = true,
  scrollThreshold = DEFAULT_SCROLL_THRESHOLD,
  blur = true,
  position = "top",
  containerRef,
  className,
}: FloatingNavbarProps) {
  const shouldReduceMotion = useReducedMotion();
  const generatedId = useId();
  const pillLayoutId = `floating-navbar-pill-${generatedId}`;

  const [internalActiveId, setInternalActiveId] = useState(items[0]?.id ?? "");
  const [isHidden, setIsHidden] = useState(false);
  const [isShrunk, setIsShrunk] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const scrollAnchor = useRef(0);
  const hidden =
    hideOnScroll && !shouldReduceMotion && !focusWithin && isHidden;

  const isControlled = controlledActiveId !== undefined;
  const activeId = isControlled ? controlledActiveId : internalActiveId;

  const { scrollY } = useScroll(
    containerRef
      ? { container: containerRef as RefObject<HTMLElement> }
      : undefined,
  );

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsShrunk(latest > SHRINK_SCROLL_DISTANCE);

    if (
      !hideOnScroll ||
      shouldReduceMotion ||
      focusWithin ||
      latest <= scrollThreshold
    ) {
      scrollAnchor.current = latest;
      setIsHidden(false);
      return;
    }

    const distance = latest - scrollAnchor.current;
    if (Math.abs(distance) >= HIDE_DISTANCE) {
      scrollAnchor.current = latest;
      setIsHidden(distance > 0);
    }
  });

  const handleSelect = (item: FloatingNavbarItem) => {
    if (!isControlled) {
      setInternalActiveId(item.id);
    }
    onActiveChange?.(item.id);
    item.onSelect?.();
  };

  const hiddenOffset = position === "top" ? -HIDE_DISTANCE : HIDE_DISTANCE;

  return (
    <motion.nav
      animate={{ opacity: hidden ? 0 : 1, y: hidden ? hiddenOffset : 0 }}
      aria-label="Primary"
      className={cn(
        "overlay-surface absolute inset-x-2 z-50 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-1 overflow-x-auto rounded-full border border-border bg-popover text-popover-foreground",
        blur && "backdrop-blur-md",
        position === "top" ? "top-4" : "bottom-4",
        isShrunk ? "px-2 py-1.5" : "px-3 py-2",
        className,
      )}
      initial={false}
      inert={hidden}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocusWithin(false);
        }
      }}
      onFocus={() => {
        setIsHidden(false);
        setFocusWithin(true);
      }}
      style={hidden ? { pointerEvents: "none" } : undefined}
      transition={shouldReduceMotion ? { duration: 0 } : HIDE_TRANSITION}
    >
      {logo ? (
        <div className="flex shrink-0 items-center px-1">{logo}</div>
      ) : null}
      <ul className="flex items-center gap-1">
        {items.map((item) => {
          const isActive = item.id === activeId;
          const linkClassName = cn(
            "focus-ring state-transition relative z-10 flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 font-medium text-xs outline-none focus-visible:ring-inset sm:px-3 sm:text-sm",
            isActive
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground",
          );

          return (
            <li className="relative" key={item.id}>
              {item.href ? (
                <a
                  aria-current={isActive ? "page" : undefined}
                  className={linkClassName}
                  href={item.href}
                  onClick={(event) => {
                    if (
                      !(
                        event.defaultPrevented ||
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                    ) {
                      handleSelect(item);
                    }
                  }}
                >
                  {item.icon ? (
                    <span aria-hidden="true">{item.icon}</span>
                  ) : null}
                  {item.label}
                </a>
              ) : (
                <SmoothButton
                  aria-current={isActive ? "page" : undefined}
                  className={cn(linkClassName, "h-auto font-normal")}
                  onClick={() => handleSelect(item)}
                  type="button"
                  variant="ghost"
                >
                  {item.icon ? (
                    <span aria-hidden="true">{item.icon}</span>
                  ) : null}
                  {item.label}
                </SmoothButton>
              )}
              {isActive && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-foreground/10"
                  layoutId={pillLayoutId}
                  transition={shouldReduceMotion ? { duration: 0 } : NAV_SPRING}
                />
              )}
            </li>
          );
        })}
      </ul>
      {actions ? (
        <div className="flex shrink-0 items-center gap-2 pl-1">{actions}</div>
      ) : null}
    </motion.nav>
  );
}
