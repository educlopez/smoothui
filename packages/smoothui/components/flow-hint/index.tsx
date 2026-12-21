"use client";

import { cn } from "@repo/smoothui-utils";
import { Command } from "lucide-react";
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface FlowHintItem {
  icon: ReactNode;
  id: string;
  label: string;
  shortcut?: string;
}
export interface FlowHintProps {
  className?: string;
  defaultSelected?: string;
  items: readonly FlowHintItem[];
  onSelect?: (id: string) => void;
}

const ROW_HEIGHT = 44;
const HINT_HEIGHT = 32;
const spring = { damping: 28, mass: 0.85, stiffness: 400 };

function HintLabel({
  index,
  item,
  active,
  anchored,
  travel,
}: {
  active: boolean;
  anchored: boolean;
  index: number;
  item: FlowHintItem;
  travel: MotionValue<number>;
}) {
  const offset = useTransform(
    travel,
    (position) => index * ROW_HEIGHT - position,
  );
  const opacity = useTransform(offset, (distance) =>
    Math.max(0, 1 - Math.abs(distance) / HINT_HEIGHT),
  );
  return (
    <motion.span
      className="absolute inset-0 flex items-center gap-2 whitespace-nowrap px-3 font-medium text-popover-foreground text-xs"
      data-flow-hint-label={active ? item.label : undefined}
      style={{ opacity: anchored ? 1 : opacity, y: anchored ? 0 : offset }}
    >
      {item.label}
      {item.shortcut ? (
        <kbd className="flex shrink-0 items-center gap-0.5 rounded-sm px-1 font-mono text-[0.62rem] opacity-70">
          <Command className="size-2.5" />
          {item.shortcut}
        </kbd>
      ) : null}
    </motion.span>
  );
}

export default function FlowHint({
  className,
  defaultSelected,
  items,
  onSelect,
}: FlowHintProps) {
  const [pointer, setPointer] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [pressed, setPressed] = useState<string | null>(
    defaultSelected ?? null,
  );
  const active = pointer ?? focused;
  const [previous, setPrevious] = useState<number | null>(null);
  const remember = (next: number) => {
    if (active !== next) {
      setPrevious(active);
    }
  };
  const item = active === null ? null : items[active];
  const reduced = useReducedMotion();
  const travel = useSpring(0, spring);
  const width = useSpring(72, spring);
  const measurement = useRef<HTMLSpanElement>(null);
  const visible = useRef(false);
  useLayoutEffect(() => {
    const node = measurement.current;
    if (!(node && item)) {
      visible.current = false;
      return;
    }
    const resize = () => {
      const next = Math.ceil(node.getBoundingClientRect().width);
      if (reduced || !visible.current) {
        width.jump(next);
      } else {
        width.set(next);
      }
      visible.current = true;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [item, reduced, width]);
  const entered = useRef(false);
  const velocity = useVelocity(travel);
  const stretch = useTransform(velocity, (speed) =>
    reduced ? 1 : 1 + Math.min(0.13, Math.abs(speed) / 3600),
  );
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.2, ease: EASE_OUT };

  useEffect(() => {
    if (active === null) {
      entered.current = false;
    } else {
      if (reduced || !entered.current) {
        travel.jump(active * ROW_HEIGHT);
      } else {
        travel.set(active * ROW_HEIGHT);
      }
      entered.current = true;
    }
  }, [active, reduced, travel]);

  return (
    <nav
      aria-label="Workspace"
      className={cn(
        "relative flex w-full max-w-[15rem] items-start gap-3",
        className,
      )}
      data-flow-hint=""
    >
      <div
        className="relative grid w-11 shrink-0"
        onPointerLeave={() => setPointer(null)}
      >
        {items.map((entry, i) => (
          <button
            aria-current={pressed === entry.id ? "page" : undefined}
            aria-keyshortcuts={
              entry.shortcut
                ? `Meta+${entry.shortcut} Control+${entry.shortcut}`
                : undefined
            }
            aria-label={entry.label}
            className={cn(
              "focus-ring grid size-11 place-items-center rounded-xl text-foreground/75 outline-none hover:bg-foreground/10 hover:text-foreground [&_svg]:size-[1.05rem]",
              pressed === entry.id && "bg-foreground/14 text-foreground",
            )}
            data-flow-hint-item={entry.id}
            key={entry.id}
            onBlur={() => setFocused(null)}
            onClick={() => {
              setPressed(entry.id);
              onSelect?.(entry.id);
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) {
                remember(i);
                setFocused(i);
              }
            }}
            onKeyDown={(event) => {
              if (!(event.metaKey || event.ctrlKey)) {
                return;
              }
              const next = items.find(
                (option) => option.shortcut === event.key,
              );
              if (next) {
                event.preventDefault();
                setPressed(next.id);
                onSelect?.(next.id);
              }
            }}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                remember(i);
                setPointer(i);
              }
            }}
            type="button"
          >
            <span aria-hidden="true">{entry.icon}</span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {item ? (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="overlay-surface pointer-events-none absolute top-1.5 left-14 grid h-8 rounded-full"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            style={{ width, y: travel }}
            transition={transition}
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-popover"
              style={{ scaleY: stretch }}
              transition={transition}
            />
            <span
              aria-hidden="true"
              className="invisible absolute inset-y-0 left-0 flex w-max items-center gap-2 whitespace-nowrap px-3 font-medium text-xs"
              ref={measurement}
            >
              {item.label}
              {item.shortcut ? (
                <span className="flex items-center gap-0.5 px-1 font-mono text-[0.62rem]">
                  <Command className="size-2.5" />
                  {item.shortcut}
                </span>
              ) : null}
            </span>
            <div className="absolute inset-0 overflow-hidden rounded-full">
              {previous !== null &&
              previous !== active &&
              !reduced &&
              items[previous] ? (
                <HintLabel
                  active={false}
                  anchored={false}
                  index={previous}
                  item={items[previous]}
                  travel={travel}
                />
              ) : null}
              {active === null ? null : (
                <HintLabel
                  active
                  anchored={Boolean(reduced)}
                  index={active}
                  item={item}
                  travel={travel}
                />
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </nav>
  );
}
