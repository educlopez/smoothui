"use client";

import { cn } from "@repo/smoothui-utils";
import { CalendarDays } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type PointerEvent, useRef, useState } from "react";

export interface WeekRailDay {
  /** ISO date (YYYY-MM-DD), only used as a calendar date, not a local timestamp. */
  date: string;
  /** Ring fill, from 0 to 1. */
  progress: number;
}

export interface WeekRailProps {
  className?: string;
  defaultIndex?: number;
  label?: string;
  locale?: string;
  onWeekChange?: (index: number) => void;
  /** Seven chronological day entries per week, ordered oldest to newest. */
  weeks: readonly (readonly WeekRailDay[])[];
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const formatDate = (
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
    new Date(date),
  );

interface Drag {
  at: number;
  id: number;
  origin: number;
  start: number;
  velocity: number;
  width: number;
  x: number;
}

function DayMark({ day, locale }: { day: WeekRailDay; locale: string }) {
  const name = formatDate(day.date, locale, {
    day: "numeric",
    month: "long",
    weekday: "long",
  });
  return (
    <li
      aria-label={`${name}, ${Math.round(clamp(day.progress, 0, 1) * 100)}%`}
      className="flex min-w-0 flex-col items-center gap-1.5"
    >
      <span className="font-semibold text-[0.65rem] text-muted-foreground uppercase tracking-wider">
        {formatDate(day.date, locale, { weekday: "narrow" })}
      </span>
      <span className="relative grid size-8 place-items-center text-xs tabular-nums sm:size-9 sm:text-sm">
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full text-warning"
          fill="none"
          viewBox="0 0 36 36"
        >
          <circle
            className="stroke-current opacity-20"
            cx="18"
            cy="18"
            r="15"
            strokeWidth="2"
          />
          <circle
            cx="18"
            cy="18"
            pathLength="1"
            r="15"
            stroke="currentColor"
            strokeDasharray={`${clamp(day.progress, 0, 1)} 1`}
            strokeLinecap="round"
            strokeWidth="2"
            transform="rotate(-90 18 18)"
          />
        </svg>
        {Number(day.date.slice(-2))}
      </span>
    </li>
  );
}

export default function WeekRail({
  className,
  defaultIndex = 0,
  label = "Strain",
  locale = "en-GB",
  onWeekChange,
  weeks,
}: WeekRailProps) {
  const last = Math.max(0, weeks.length - 1);
  const [index, setIndex] = useState(() => clamp(defaultIndex, 0, last));
  const [direction, setDirection] = useState(1);
  const [dragging, setDragging] = useState(false);
  const track = useMotionValue(-index);
  const x = useTransform(track, (value) => `${value * 100}%`);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const drag = useRef<Drag | null>(null);
  const reduced = useReducedMotion();
  const active = clamp(index, 0, last);
  const firstDay = weeks[active]?.[0]?.date;
  const month = firstDay
    ? formatDate(firstDay, locale, { month: "short" })
    : "";
  const monthName = firstDay
    ? formatDate(firstDay, locale, { month: "long", year: "numeric" })
    : "";

  const settle = (requested: number) => {
    const next = clamp(requested, 0, last);
    animation.current?.stop();
    if (reduced) {
      track.set(-next);
    } else {
      animation.current = animate(track, -next, {
        duration: 0.3,
        ease: [0.2, 0.75, 0.25, 1],
      });
    }
    if (next !== active) {
      setDirection(Math.sign(next - active));
      setIndex(next);
      onWeekChange?.(next);
    }
  };

  const start = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary || last < 1) {
      return;
    }
    animation.current?.stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      at: event.timeStamp,
      id: event.pointerId,
      origin: track.get(),
      start: event.clientX,
      velocity: 0,
      width: event.currentTarget.clientWidth,
      x: event.clientX,
    };
    setDragging(true);
  };

  const move = (event: PointerEvent<HTMLElement>) => {
    const gesture = drag.current;
    if (!gesture || event.pointerId !== gesture.id) {
      return;
    }
    const raw =
      gesture.origin + (event.clientX - gesture.start) / gesture.width;
    const edge = clamp(raw, -last, 0);
    gesture.velocity =
      (event.clientX - gesture.x) / Math.max(1, event.timeStamp - gesture.at);
    gesture.at = event.timeStamp;
    gesture.x = event.clientX;
    if (!reduced) {
      track.set(edge + (raw - edge) * 0.15);
    }
  };

  const finish = (event: PointerEvent<HTMLElement>, cancelled = false) => {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    setDragging(false);
    const delta = event.clientX - gesture.start;
    const velocity = event.timeStamp - gesture.at < 85 ? gesture.velocity : 0;
    const projection = delta + clamp(velocity * 85, -110, 110);
    const snap =
      !cancelled && Math.abs(projection) > gesture.width * 0.22
        ? active - Math.sign(projection)
        : active;
    settle(snap);
  };

  if (weeks.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={label}
      className={cn(
        "w-full max-w-[25rem] overflow-hidden rounded-3xl border border-border bg-card [background-image:radial-gradient(ellipse_at_68%_-25%,color-mix(in_oklab,var(--color-warning)_25%,transparent),transparent_75%)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
        <div className="font-medium text-foreground tracking-tight">
          {label}
        </div>
        <div className="flex h-7 items-center gap-1.5 rounded-full bg-warning/12 px-2.5 text-foreground">
          <CalendarDays aria-hidden="true" className="size-3 text-warning" />
          <div
            aria-hidden="true"
            className="relative grid min-w-7 place-items-center overflow-hidden [perspective:70px]"
          >
            <AnimatePresence
              custom={direction}
              initial={false}
              mode="popLayout"
            >
              <motion.span
                animate="shown"
                className="origin-center font-semibold text-[0.65rem] uppercase tracking-wider"
                custom={direction}
                exit="out"
                initial="in"
                key={monthName}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 0.24, ease: [0.2, 0.65, 0.25, 1] }
                }
                variants={{
                  in: (sign: number) => ({
                    opacity: 0,
                    rotateX: sign * -70,
                    y: sign * 7,
                  }),
                  out: (sign: number) => ({
                    opacity: 0,
                    rotateX: sign * 70,
                    y: sign * -7,
                  }),
                  shown: { opacity: 1, rotateX: 0, y: 0 },
                }}
              >
                {month}
              </motion.span>
            </AnimatePresence>
          </div>
          <span aria-live="polite" className="sr-only">
            {monthName}
          </span>
        </div>
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: The named swipe region has keyboard navigation. */}
      <section
        aria-label="Weeks. Use left and right arrow keys to change week"
        className={cn(
          "focus-ring touch-pan-y overflow-hidden pb-5 outline-none focus-visible:ring-inset",
          last > 0 && (dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
        data-week={active}
        data-week-rail=""
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            settle(active + (event.key === "ArrowRight" ? 1 : -1));
          }
        }}
        onLostPointerCapture={(event) => finish(event, true)}
        onPointerCancel={(event) => finish(event, true)}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={(event) => finish(event)}
        tabIndex={last > 0 ? 0 : undefined}
      >
        <motion.div className="flex w-full select-none" style={{ x }}>
          {weeks.map((week, i) => (
            <ul
              aria-hidden={i !== active}
              className="grid w-full shrink-0 grid-cols-7 px-2.5"
              key={week[0]?.date}
            >
              {week.map((day) => (
                <DayMark day={day} key={day.date} locale={locale} />
              ))}
            </ul>
          ))}
        </motion.div>
      </section>
    </section>
  );
}
