"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  type MotionStyle,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT } from "../../lib/animation";

export interface LinkedColumn {
  content: ReactNode;
  description: string;
  id: string;
  title: string;
}

export interface LinkedColumnsProps {
  className?: string;
  columns: readonly LinkedColumn[];
  defaultWidth?: number;
  widths?: readonly number[];
}
const defaults = [148, 184, 220, 264];
const closest = (values: readonly number[], picked: number) =>
  values.reduce(
    (best, next) =>
      Math.abs(next - picked) < Math.abs(best - picked) ? next : best,
    values[0] ?? 184,
  );

export default function LinkedColumns({
  columns,
  className,
  defaultWidth = 184,
  widths = defaults,
}: LinkedColumnsProps) {
  const reduced = useReducedMotion();
  const options = widths.length ? widths : defaults;
  const [picked, setPicked] = useState(closest(options, defaultWidth));
  const [holding, setHolding] = useState<number | null>(null);
  const width = useMotionValue(picked);
  const display = useTransform(width, (value) => `${value}px`);
  const body = useRef<HTMLDivElement>(null);
  const tween = useRef<ReturnType<typeof animate> | null>(null);
  const gesture = useRef<{
    boundary: number;
    initial: number;
    origin: number;
    scroll: number;
    pointer: number;
  } | null>(null);
  useEffect(() => () => tween.current?.stop(), []);
  function stop(cancel: boolean) {
    const active = gesture.current;
    if (!active) {
      return;
    }
    gesture.current = null;
    setHolding(null);
    const target = cancel ? active.initial : closest(options, width.get());
    setPicked(target);
    if (reduced) {
      width.set(target);
      return;
    }
    tween.current = animate(width, target, {
      damping: 27,
      mass: 0.65,
      stiffness: 340,
      type: "spring",
    });
  }
  function keyboard(direction: number) {
    const sorted = [...options].sort((a, b) => a - b);
    const index = sorted.indexOf(picked);
    const next =
      sorted[Math.min(sorted.length - 1, Math.max(0, index + direction))] ??
      picked;
    setPicked(next);
    tween.current?.stop();
    if (reduced) {
      width.set(next);
    } else {
      tween.current = animate(width, next, {
        damping: 32,
        stiffness: 400,
        type: "spring",
      });
    }
  }
  return (
    <div
      className={cn(
        "relative w-full max-w-[43rem] overflow-hidden rounded-xl border border-border bg-card text-foreground",
        className,
      )}
    >
      <div
        className="hide-scrollbar overflow-x-auto overscroll-x-contain"
        ref={body}
      >
        <motion.div
          data-linked-columns=""
          className="flex w-max min-w-full"
          style={{ "--linked-width": display } as MotionStyle}
        >
          {columns.map((column, index) => (
            <section
              className="relative min-h-60 w-[var(--linked-width)] shrink-0 border-border border-r px-3 py-3 last:border-r-0"
              key={column.id}
              data-linked-column=""
            >
              <header className="mb-3 min-h-[3.1rem]">
                <h3 className="truncate font-semibold text-xs">
                  {column.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">
                  {column.description}
                </p>
              </header>
              <motion.div
                animate={{ opacity: holding === null || reduced ? 1 : 0 }}
                transition={reduced ? DURATION_INSTANT : { duration: 0.15 }}
                className="relative overflow-hidden"
              >
                {column.content}
              </motion.div>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-18 grid gap-2"
                animate={{ opacity: holding === null || reduced ? 0 : 1 }}
                initial={false}
                transition={reduced ? DURATION_INSTANT : { duration: 0.15 }}
              >
                <span className="h-21 rounded-md bg-muted" />
                <span className="h-12 rounded-md bg-muted" />
              </motion.div>
              {index < columns.length - 1 ? (
                <button
                  aria-label={`Resize all columns at ${column.title}`}
                  type="button"
                  aria-description={`Shared width: ${picked} pixels. Drag or use Left and Right.`}
                  className={cn(
                    "focus-ring group absolute inset-y-1 -right-3.5 pointer-coarse:-right-5 z-10 pointer-coarse:w-10 w-7 cursor-col-resize touch-none rounded-lg outline-none",
                    holding === index && "z-20",
                  )}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      stop(true);
                    }
                    if (
                      event.key === "ArrowLeft" ||
                      event.key === "ArrowRight"
                    ) {
                      event.preventDefault();
                      keyboard(event.key === "ArrowLeft" ? -1 : 1);
                    }
                  }}
                  onPointerDown={(event) => {
                    if (!event.isPrimary || event.button !== 0) {
                      return;
                    }
                    event.currentTarget.setPointerCapture(event.pointerId);
                    tween.current?.stop();
                    gesture.current = {
                      boundary: index + 1,
                      initial: picked,
                      origin: event.clientX,
                      pointer: event.pointerId,
                      scroll: body.current?.scrollLeft ?? 0,
                    };
                    setHolding(index);
                  }}
                  onPointerMove={(event) => {
                    const drag = gesture.current;
                    if (drag?.pointer !== event.pointerId) {
                      return;
                    }
                    const min = Math.min(...options),
                      max = Math.max(...options);
                    const raw =
                      drag.initial +
                      (event.clientX - drag.origin) / drag.boundary;
                    const detent = Math.max(min, Math.min(max, raw));
                    const next = detent + (raw - detent) * 0.2;
                    const shown = Math.max(100, next);
                    width.set(shown);
                    if (body.current) {
                      body.current.scrollLeft =
                        drag.scroll +
                        drag.boundary * (shown - drag.initial) -
                        (event.clientX - drag.origin);
                    }
                  }}
                  onPointerUp={() => stop(false)}
                  onPointerCancel={() => stop(true)}
                  onLostPointerCapture={() => stop(true)}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "state-transition absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-transparent group-hover:bg-foreground/30 group-focus-visible:bg-foreground/50",
                      holding === index && "bg-brand group-hover:bg-brand",
                    )}
                  />
                </button>
              ) : null}
            </section>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
