"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT, SPRING_SNAPPY } from "../../lib/animation";

export interface ExpandableNavbarItem {
  id: string;
  label: string;
  panel: ReactNode;
}

export interface ExpandableNavbarProps {
  className?: string;
  closeDelay?: number;
  items: ExpandableNavbarItem[];
  onOpenChange?: (id: string | null) => void;
  openId?: string | null;
  openOnHover?: boolean;
  width?: number | string;
}

const FOCUSABLE =
  "a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex='0']";
const DEFAULT_CLOSE_DELAY = 200;

export default function ExpandableNavbar({
  items,
  openId: controlled,
  onOpenChange,
  openOnHover = true,
  closeDelay = DEFAULT_CLOSE_DELAY,
  width = 640,
  className,
}: ExpandableNavbarProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const nav = useRef<HTMLElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const panels = useRef(new Map<string, HTMLElement>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinned = useRef<string | null>(null);
  const focusOnOpen = useRef<string | null>(null);
  const [uncontrolled, setUncontrolled] = useState<string | null>(null);
  const open = controlled === undefined ? uncontrolled : controlled;
  const active = items.some((item) => item.id === open) ? open : null;
  const [height, setHeight] = useState<number | "auto">("auto");

  const stopClose = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const setOpen = useCallback(
    (next: string | null) => {
      if (next === open) {
        return;
      }
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange],
  );

  const close = useCallback(() => {
    stopClose();
    pinned.current = null;
    focusOnOpen.current = null;
    setOpen(null);
  }, [stopClose, setOpen]);

  useLayoutEffect(() => {
    const panel = active === null ? undefined : panels.current.get(active);
    if (!panel) {
      setHeight(0);
      return;
    }
    const measure = () => setHeight(panel.offsetHeight);
    measure();
    if (active === focusOnOpen.current) {
      focusOnOpen.current = null;
      panel.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [active]);

  useEffect(() => {
    if (!active) {
      return;
    }
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !nav.current?.contains(event.target)
      ) {
        close();
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      stopClose();
      document.removeEventListener("pointerdown", outside);
    };
  }, [active, close, stopClose]);

  const preview = (event: ReactPointerEvent, next: string) => {
    if (
      event.pointerType !== "mouse" ||
      !openOnHover ||
      !matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    stopClose();
    const activePanel = active ? panels.current.get(active) : undefined;
    if (
      (pinned.current === active && active !== null) ||
      activePanel?.contains(document.activeElement)
    ) {
      return;
    }
    setOpen(next);
  };

  const leave = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse" || !active || pinned.current === active) {
      return;
    }
    stopClose();
    timer.current = setTimeout(() => {
      timer.current = null;
      if (!panels.current.get(active)?.contains(document.activeElement)) {
        close();
      }
    }, closeDelay);
  };

  const toggle = (next: string) => {
    stopClose();
    if (active === next && pinned.current === next) {
      close();
    } else {
      pinned.current = next;
      setOpen(next);
    }
  };

  const keyboard = (event: KeyboardEvent<HTMLButtonElement>, next: string) => {
    if (event.key !== "ArrowDown") {
      return;
    }
    event.preventDefault();
    stopClose();
    pinned.current = next;
    if (active === next) {
      panels.current.get(next)?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    } else {
      focusOnOpen.current = next;
      setOpen(next);
    }
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape closes a disclosure from either a trigger or one of its links.
    <nav
      aria-label="Expandable navigation"
      className={cn(
        "relative w-full max-w-full rounded-2xl border border-border bg-card shadow-sm",
        className,
      )}
      onBlur={(event) => {
        if (
          active &&
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          close();
        }
      }}
      onKeyDown={(event) => {
        if (active && event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          event.stopPropagation();
          buttons.current.get(active)?.focus();
          close();
        }
      }}
      onPointerEnter={stopClose}
      onPointerLeave={leave}
      ref={nav}
      style={{ width }}
    >
      <ul className="flex flex-wrap items-center gap-1 p-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <SmoothButton
              aria-controls={`nav-panel-${id}-${item.id}`}
              aria-expanded={item.id === active}
              className={cn(
                "min-h-10 gap-1.5 rounded-lg px-2.5 font-medium text-sm sm:px-3",
                item.id === active && "bg-primary text-primary-foreground",
              )}
              id={`nav-trigger-${id}-${item.id}`}
              onClick={() => toggle(item.id)}
              onKeyDown={(event) => keyboard(event, item.id)}
              onPointerEnter={(event) => preview(event, item.id)}
              ref={(node) => {
                if (node) {
                  buttons.current.set(item.id, node);
                } else {
                  buttons.current.delete(item.id);
                }
              }}
              type="button"
              variant="ghost"
            >
              {item.label}
              <svg
                aria-hidden="true"
                className={cn(
                  "size-3 text-muted-foreground transition-transform motion-reduce:transition-none",
                  item.id === active && "rotate-180",
                )}
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                viewBox="0 0 16 16"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </SmoothButton>
          </li>
        ))}
      </ul>
      <motion.div
        animate={{ height: active ? height : 0 }}
        className="overflow-hidden"
        initial={false}
        style={{ height: active ? "auto" : 0 }}
        transition={reduce ? DURATION_INSTANT : SPRING_SNAPPY}
      >
        {items.map((item) => (
          <section
            aria-labelledby={`nav-trigger-${id}-${item.id}`}
            className="border-border border-t p-2"
            hidden={item.id !== active}
            id={`nav-panel-${id}-${item.id}`}
            key={item.id}
            ref={(node) => {
              if (node) {
                panels.current.set(item.id, node);
              } else {
                panels.current.delete(item.id);
              }
            }}
          >
            <motion.div
              animate={
                item.id === active
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: reduce ? 0 : -5 }
              }
              initial={false}
              transition={
                reduce ? DURATION_INSTANT : { duration: 0.18, ease: EASE_OUT }
              }
            >
              {item.panel}
            </motion.div>
          </section>
        ))}
      </motion.div>
    </nav>
  );
}
