"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface DockLedgerItem {
  children?: readonly DockLedgerItem[];
  icon: ReactNode;
  id: string;
  label: string;
}
export interface DockLedgerProps {
  className?: string;
  menu: readonly DockLedgerItem[];
  onSelect?: (item: DockLedgerItem) => void;
  shortcuts: readonly DockLedgerItem[];
}

export default function DockLedger({
  className,
  shortcuts,
  menu,
  onSelect,
}: DockLedgerProps) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [sub, setSub] = useState<DockLedgerItem | null>(null);
  const [tip, setTip] = useState<{ label: string; x: number } | null>(null);
  const position = useRef(0);

  function showTip(label: string, button: EventTarget | null) {
    if (!(button instanceof HTMLButtonElement)) {
      return;
    }
    const root = panel.current?.getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    if (root) {
      const x = bounds.left + bounds.width / 2 - root.left;
      position.current = x;
      setTip({ label, x });
    }
  }
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusFirst = useRef(false);
  const restore = useRef(false);
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.24, ease: EASE_OUT };
  const items = sub?.children ?? menu;
  useEffect(() => {
    if (expanded && focusFirst.current) {
      focusFirst.current = false;
      const currentLevel = Array.from(
        panel.current?.querySelectorAll<HTMLElement>("[data-dock-level]") ?? [],
      ).find((element) => element.dataset.dockLevel === (sub?.id ?? "menu"));
      currentLevel?.querySelector("button")?.focus({ preventScroll: true });
    }
    if (!expanded && restore.current) {
      restore.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [expanded, sub]);
  useEffect(() => {
    if (!expanded) {
      return;
    }
    const close = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !panel.current?.contains(event.target)
      ) {
        setExpanded(false);
        setSub(null);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [expanded]);
  function choose(item: DockLedgerItem, keyboard: boolean) {
    if (item.children?.length) {
      focusFirst.current = keyboard;
      setSub(item);
      setTip(null);
      setExpanded(true);
      return;
    }
    onSelect?.(item);
    if (expanded) {
      restore.current = keyboard;
      setSub(null);
      setExpanded(false);
    }
  }
  return (
    <div
      className={cn(
        "flex min-h-60 w-full items-end justify-center px-4 pb-8",
        className,
      )}
    >
      <div className="relative">
        <AnimatePresence initial={false}>
          {tip && !expanded ? (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full left-0 mb-2"
              data-dock-tip=""
              animate={{ opacity: 1, x: tip.x }}
              initial={{ opacity: 0, x: position.current }}
              exit={{ opacity: 0 }}
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.19, ease: EASE_OUT }
              }
            >
              <span className="relative block -translate-x-1/2 whitespace-nowrap text-foreground text-xs">
                {tip.label}
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>
        {/* A single surface changes its extents without replacing the panel. */}
        <motion.div
          className="overlay-surface origin-bottom overflow-hidden bg-popover text-popover-foreground"
          data-dock-ledger=""
          ref={panel}
          style={{ borderRadius: expanded ? 18 : 26 }}
          layout
          transition={{ layout: transition }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {expanded ? (
              <motion.div
                aria-label={sub?.label ?? "Dock destinations"}
                data-dock-level={sub?.id ?? "menu"}
                role="group"
                key={sub?.id ?? "menu"}
                className="grid w-54 gap-0.5 p-1.5"
                animate={{ opacity: 1, y: 0 }}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                exit={{ opacity: 0, y: reduced ? 0 : -4 }}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : { duration: 0.13, ease: EASE_OUT }
                }
              >
                {sub ? (
                  <button
                    type="button"
                    className="focus-ring flex min-h-9 items-center gap-2 rounded-lg px-2 text-left text-xs outline-none hover:bg-muted"
                    onClick={(event) => {
                      focusFirst.current = event.detail === 0;
                      setSub(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        focusFirst.current = true;
                        setSub(null);
                      }
                    }}
                  >
                    <ArrowLeft aria-hidden="true" className="size-3" />
                    Back
                  </button>
                ) : null}
                {items.map((item) => (
                  <button
                    type="button"
                    className="focus-ring state-transition flex min-h-9 min-w-0 items-center gap-2 rounded-lg px-2 text-left text-xs outline-none hover:bg-muted"
                    key={item.id}
                    onClick={(event) => choose(item, event.detail === 0)}
                    onKeyDown={(event) => {
                      if (event.key !== "Escape") {
                        return;
                      }
                      if (sub) {
                        focusFirst.current = true;
                        setSub(null);
                        return;
                      }
                      restore.current = true;
                      setExpanded(false);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-4 shrink-0 place-items-center [&_svg]:size-3.5"
                    >
                      {item.icon}
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.children?.length ? (
                      <ChevronRight aria-hidden="true" className="size-3" />
                    ) : null}
                  </button>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="bar"
                className="flex p-1"
                animate={{ opacity: 1, y: 0 }}
                initial={reduced ? false : { opacity: 0, y: -4 }}
                exit={{ opacity: 0, y: reduced ? 0 : 4 }}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : { duration: 0.14, ease: EASE_OUT }
                }
              >
                {shortcuts.map((item) => (
                  <motion.button
                    type="button"
                    aria-label={item.label}
                    key={item.id}
                    className="focus-ring grid size-9 place-items-center rounded-full outline-none hover:bg-muted [&_svg]:size-3.5"
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") {
                        showTip(item.label, event.currentTarget);
                      }
                    }}
                    onPointerLeave={() => setTip(null)}
                    onFocus={(event) =>
                      showTip(item.label, event.currentTarget)
                    }
                    onBlur={() => setTip(null)}
                    onClick={(event) => choose(item, event.detail === 0)}
                  >
                    {item.icon}
                  </motion.button>
                ))}
                <motion.button
                  type="button"
                  aria-label="More"
                  aria-expanded={false}
                  ref={trigger}
                  className="focus-ring grid size-9 place-items-center rounded-full outline-none hover:bg-muted"
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      showTip("More", event.currentTarget);
                    }
                  }}
                  onPointerLeave={() => setTip(null)}
                  onFocus={(event) => showTip("More", event.currentTarget)}
                  onBlur={() => setTip(null)}
                  onClick={(event) => {
                    focusFirst.current = event.detail === 0;
                    setTip(null);
                    setExpanded(true);
                  }}
                >
                  <ChevronsUpDown className="size-3.5" aria-hidden="true" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
