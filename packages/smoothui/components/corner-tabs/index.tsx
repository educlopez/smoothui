"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

const RAIL = "M 28 31 H 281 A 68 68 0 0 1 349 99 V 315";
const SLOTS = [
  [57, 91],
  [171, 105],
  [316, 153],
  [483, 119],
] as const;
const TRACK_LENGTH = 576;

export interface CornerTab {
  content: ReactNode;
  id: string;
  label: string;
}

export interface CornerTabsProps {
  className?: string;
  defaultValue?: string;
  items: readonly CornerTab[];
  onValueChange?: (id: string) => void;
}

export default function CornerTabs({
  items,
  defaultValue,
  onValueChange,
  className,
}: CornerTabsProps) {
  const id = useId();
  const tabs = items.slice(0, SLOTS.length);
  const [value, setValue] = useState(defaultValue);
  const [hovered, setHovered] = useState<string>();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();
  const selected = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === value),
  );
  const active = tabs[selected];
  if (!active) {
    return null;
  }

  function select(index: number) {
    const item = tabs[index];
    if (item && index !== selected) {
      setValue(item.id);
      onValueChange?.(item.id);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (index - 1 + tabs.length) % tabs.length;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (index + 1) % tabs.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = tabs.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus();
  }

  return (
    <div
      className={cn(
        "relative isolate aspect-square w-full max-w-[25rem] overflow-hidden rounded-3xl border border-border bg-primary",
        className,
      )}
      data-corner-tabs=""
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand/15 via-transparent to-info/25"
      />
      {tabs.map((tab, index) => (
        <div
          aria-labelledby={`${id}-tab-${index}`}
          className="absolute inset-[15%_13.7%_5%_5%] overflow-hidden rounded-[inherit] border border-border bg-card"
          hidden={index !== selected}
          id={`${id}-panel-${index}`}
          key={tab.id}
          role="tabpanel"
        >
          <AnimatePresence initial={false}>
            {index === selected ? (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="size-full"
                initial={reduced ? false : { opacity: 0, y: 5 }}
                key={tab.id}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : { duration: 0.26, ease: EASE_OUT }
                }
              >
                {tab.content}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ))}
      <div
        aria-label="Workspace views"
        className="pointer-events-none absolute inset-0"
        role="tablist"
      >
        {tabs.map((item, index) => {
          const [center, run] = SLOTS[index] ?? SLOTS[0];
          const filled = selected === index || hovered === item.id;
          const railId = `${id}-rail-${index}`;
          return (
            <button
              aria-controls={`${id}-panel-${index}`}
              aria-label={item.label}
              aria-selected={selected === index}
              className="group pointer-events-none absolute inset-0 outline-none focus-within:[--corner-focus:1]"
              id={`${id}-tab-${index}`}
              key={item.id}
              onClick={() => select(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setHovered(item.id);
                }
              }}
              onPointerLeave={() =>
                setHovered((current) =>
                  current === item.id ? undefined : current,
                )
              }
              ref={(node) => {
                buttons.current[index] = node;
              }}
              role="tab"
              tabIndex={selected === index ? 0 : -1}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="size-full overflow-visible"
                viewBox="0 0 376 376"
              >
                <defs>
                  <path d={RAIL} id={railId} />
                </defs>
                <path
                  className="pointer-events-none fill-none stroke-ring opacity-[var(--corner-focus,0)]"
                  d={RAIL}
                  pathLength={TRACK_LENGTH}
                  strokeDasharray={`${run} 600`}
                  strokeDashoffset={run / 2 - center}
                  strokeLinecap="round"
                  strokeWidth="33"
                />
                <motion.path
                  animate={{ opacity: filled ? 0.94 : 0.5 }}
                  className="pointer-events-none fill-none stroke-card"
                  d={RAIL}
                  initial={false}
                  pathLength={TRACK_LENGTH}
                  strokeDasharray={`${run} 600`}
                  strokeDashoffset={run / 2 - center}
                  strokeLinecap="round"
                  strokeWidth="28"
                  transition={
                    reduced
                      ? DURATION_INSTANT
                      : { duration: 0.23, ease: EASE_OUT }
                  }
                />
                <text
                  className="pointer-events-none fill-foreground font-medium text-[11px]"
                  dy="4"
                  textAnchor="middle"
                >
                  <textPath
                    href={`#${railId}`}
                    startOffset={`${(center / TRACK_LENGTH) * 100}%`}
                  >
                    {item.label}
                  </textPath>
                </text>
                <path
                  className="pointer-events-auto cursor-pointer fill-none stroke-transparent"
                  d={RAIL}
                  data-corner-hit={center / TRACK_LENGTH}
                  pathLength={TRACK_LENGTH}
                  strokeDasharray={`${run} 600`}
                  strokeDashoffset={run / 2 - center}
                  strokeLinecap="round"
                  strokeWidth="39"
                />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
