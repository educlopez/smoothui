"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface PhaseNight {
  date: string;
  minutes: readonly [deep: number, rem: number, light: number, awake: number];
}
export interface PhaseRange {
  id: string;
  label: string;
  nights: readonly PhaseNight[];
  period: string;
  score: number;
  timeline?: readonly number[];
}
export interface PhaseLedgerProps {
  className?: string;
  onRangeChange?: (range: PhaseRange) => void;
  ranges: readonly PhaseRange[];
}

const labels = ["Deep", "REM", "Light", "Awake"];
const ink = [
  "var(--color-foreground)",
  "var(--color-brand)",
  "var(--color-info)",
  "var(--color-warning)",
];
const format = (n: number) =>
  `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, "0")}m`;
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const stage = 98;
const chartWidth = 398;

export default function PhaseLedger({
  className,
  ranges,
  onRangeChange,
}: PhaseLedgerProps) {
  const [picked, setPicked] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState<number | null>(null);
  const active = ranges[picked] ?? ranges[0];
  const reduced = useReducedMotion();
  if (!active) {
    return null;
  }
  const { nights } = active;
  const averages = labels.map((_, phase) =>
    Math.round(
      nights.reduce((s, night) => s + (night.minutes[phase] ?? 0), 0) /
        (nights.length || 1),
    ),
  );
  const total = sum(averages);
  const asleep = sum(averages.slice(0, 3));
  const maximum = Math.max(1, ...nights.map((night) => sum(night.minutes)));
  const slot = chartWidth / Math.max(1, nights.length);
  const track = active.timeline;
  const item =
    !track && (keyboard ?? hover) !== null
      ? nights[keyboard ?? hover ?? 0]
      : undefined;
  const selected = keyboard ?? hover ?? 0;
  const tooltipX = (selected + 0.5) * slot;
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.24, ease: EASE_OUT };

  return (
    <section
      aria-label="Sleep stages"
      className={cn(
        "relative w-full max-w-[31rem] rounded-2xl border border-border bg-card p-4 text-foreground sm:p-5",
        className,
      )}
      data-phase-range={active.id}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-medium text-sm">{active.period}</div>
        <div
          aria-label="Chart range"
          className="flex rounded-lg bg-muted p-0.5"
          role="group"
        >
          {ranges.map((range, i) => (
            <button
              aria-pressed={i === picked}
              className={cn(
                "focus-ring min-h-9 rounded-md px-2.5 text-xs outline-none hover:text-foreground",
                i === picked
                  ? "bg-card font-semibold text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
              key={range.id}
              onClick={() => {
                setPicked(i);
                setHover(null);
                setKeyboard(null);
                onRangeChange?.(range);
              }}
              type="button"
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
      <dl className="my-3 grid grid-cols-[auto_1fr_1fr_1fr] items-end gap-3">
        <div>
          <dt className="text-muted-foreground text-xs">Score</dt>
          <dd className="text-[1.9rem] tabular-nums leading-none tracking-tight sm:text-4xl">
            {active.score}
            <span className="pl-0.5 text-muted-foreground text-xs">/100</span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Asleep</dt>
          <dd className="whitespace-nowrap font-medium text-xs tabular-nums sm:text-sm">
            {format(asleep)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">In bed</dt>
          <dd className="whitespace-nowrap font-medium text-xs tabular-nums sm:text-sm">
            {format(total)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">Efficiency</dt>
          <dd className="font-medium text-xs tabular-nums sm:text-sm">
            {total ? Math.round((asleep / total) * 100) : 0}%
          </dd>
        </div>
      </dl>
      {/** biome-ignore lint/a11y/noNoninteractiveElementInteractions: The chart supplies a keyboard scrubbing equivalent. */}
      <section
        aria-label="Sleep stage timeline"
        className="focus-ring relative touch-pan-y rounded-md outline-none"
        data-phase-plot=""
        onBlur={() => setKeyboard(null)}
        onKeyDown={(event) => {
          if (track || !nights.length) {
            return;
          }
          if (event.key === "Escape") {
            setKeyboard(null);
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setHover(null);
            setKeyboard((prev) =>
              Math.min(
                nights.length - 1,
                Math.max(
                  0,
                  (prev ?? -1) + (event.key === "ArrowRight" ? 1 : -1),
                ),
              ),
            );
          }
        }}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          if (track) {
            return;
          }
          const box = event.currentTarget.getBoundingClientRect();
          setKeyboard(null);
          setHover(
            Math.max(
              0,
              Math.min(
                nights.length - 1,
                Math.floor(
                  ((event.clientX - box.x) / box.width) * nights.length,
                ),
              ),
            ),
          );
        }}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: A single focus stop for the whole chart.
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="block h-auto w-full"
          viewBox={`0 0 ${chartWidth} 106`}
          preserveAspectRatio="none"
        >
          {[13, 37, 61, 85].map((line) => (
            <path
              className="stroke-border"
              d={`M0 ${line}H${chartWidth}`}
              key={line}
              strokeDasharray="2 4"
            />
          ))}
          <AnimatePresence initial={false}>
            <motion.g
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              initial={false}
              key={active.id}
              transition={transition}
            >
              {track
                ? track.map((step, i) => {
                    const x = (chartWidth * i) / track.length;
                    const y = 16 + (3 - step) * 23;
                    const width = chartWidth / track.length;
                    return (
                      <motion.rect
                        animate={{ opacity: 1, scaleY: 1 }}
                        fill={ink[step]}
                        height="15"
                        initial={
                          reduced ? false : { opacity: 0.25, scaleY: 0.18 }
                        }
                        key={`step-${x}`}
                        rx="3"
                        style={{ transformOrigin: `${x}px ${y + 15}px` }}
                        transition={{
                          ...transition,
                          delay: reduced ? 0 : Math.min(i * 0.008, 0.15),
                        }}
                        width={width - 1.1}
                        x={x}
                        y={y}
                      />
                    );
                  })
                : nights.map((night, i) => (
                    <motion.g
                      animate={{
                        opacity: hover === null || hover === i ? 1 : 0.71,
                        scaleY: 1,
                      }}
                      initial={
                        reduced ? false : { opacity: 0.45, scaleY: 0.06 }
                      }
                      key={night.date}
                      style={{ transformOrigin: `${i * slot}px 100px` }}
                      transition={{
                        ...transition,
                        delay:
                          reduced || hover !== null
                            ? 0
                            : Math.min(0.14, 0.01 * i),
                      }}
                    >
                      {night.minutes.map((value, j) => {
                        const cumulative = sum(night.minutes.slice(0, j + 1));
                        const x = i * slot + slot * 0.18;
                        return (
                          <rect
                            fill={ink[j]}
                            height={Math.max(0, (value * stage) / maximum - 2)}
                            key={labels[j]}
                            opacity={j === 0 ? 0.65 : 0.83}
                            rx="2"
                            width={slot * 0.64}
                            x={x}
                            y={100 - (cumulative * stage) / maximum}
                          />
                        );
                      })}
                    </motion.g>
                  ))}
            </motion.g>
          </AnimatePresence>
          {item ? (
            <path
              className="stroke-foreground/30"
              d={`M${tooltipX} 0v100`}
              strokeDasharray="3 3"
            />
          ) : null}
        </svg>
        {item ? (
          <div
            className="overlay-surface pointer-events-none absolute top-0 z-10 rounded-lg bg-popover p-2 text-popover-foreground text-xs"
            role="status"
            style={{
              left: `${(tooltipX / chartWidth) * 100}%`,
              transform: `translateX(${selected > nights.length / 2 ? "-100%" : "5%"} )`,
            }}
          >
            <div className="whitespace-nowrap text-[0.63rem]">{item.date}</div>
            <div className="whitespace-nowrap font-semibold">
              {format(sum(item.minutes.slice(0, 3)))} asleep
            </div>
          </div>
        ) : null}
      </section>
      <div
        aria-hidden="true"
        className="flex justify-between text-[0.62rem] text-muted-foreground tabular-nums"
      >
        {track ? (
          <>
            <span>22:30</span>
            <span>02:30</span>
            <span>06:30</span>
          </>
        ) : (
          <>
            <span>{nights[0]?.date}</span>
            <span>{nights[Math.floor(nights.length / 2)]?.date}</span>
            <span>{nights.at(-1)?.date}</span>
          </>
        )}
      </div>
      <div aria-hidden="true" className="mt-3 flex h-1.5 gap-0.5">
        {averages.map((value, i) => (
          <div
            className="rounded-full"
            key={labels[i]}
            style={{ background: ink[i], flexGrow: value }}
          />
        ))}
      </div>
      <dl className="mt-2 grid grid-cols-4 gap-1">
        {labels.map((label, i) => (
          <div key={label}>
            <dt className="text-[0.65rem] text-muted-foreground">{label}</dt>
            <dd className="whitespace-nowrap font-mono text-[0.68rem]">
              {format(averages[i] ?? 0)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
