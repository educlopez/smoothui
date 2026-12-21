"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import {
  FIRST,
  FLOOR,
  getRelief,
  HALF_LIFE,
  HEIGHT,
  SPAN,
  WIDTH,
  xFor,
} from "./relief";

export interface CurveDose {
  amount: number;
  hour: number;
  label: string;
}

export interface CaffeineTraceProps {
  bedtime?: number;
  className?: string;
  doses: readonly CurveDose[];
  onDosesChange?: (doses: CurveDose[]) => void;
}

const ticks = [6, 12, 18, 24, 30];
const clock = (hour: number) =>
  `${String(Math.floor(hour) % 24).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
const clampHour = (hour: number) =>
  Math.min(FIRST + SPAN, Math.max(FIRST, hour));
const mg = (value: number) => Math.round(value);

export default function CaffeineTrace({
  className,
  doses,
  onDosesChange,
  bedtime = 23,
}: CaffeineTraceProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const track = useRef<HTMLElement>(null);
  const grab = useRef<{
    start: number;
    pointer: number;
    hour: number;
    index: number;
  } | null>(null);
  const [offsets, setOffsets] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState<{ index: number; hour: number } | null>(
    null,
  );
  const active = draft?.index ?? hovered ?? picked;
  const sorted = useMemo(
    () => [...doses].sort((a, b) => a.hour - b.hour),
    [doses],
  );
  const scheduled = useMemo(
    () =>
      sorted.map((dose, i) => ({
        ...dose,
        hour:
          draft?.index === i ? draft.hour : (offsets[dose.label] ?? dose.hour),
      })),
    [draft, offsets, sorted],
  );
  const { accents, amount, crest, tones, yFor } = useMemo(
    () => getRelief(scheduled),
    [scheduled],
  );
  const selected = active === null ? undefined : scheduled[active];
  const reschedule = (index: number, next: number) => {
    const dose = scheduled[index];
    if (dose) {
      setOffsets((before) => ({ ...before, [dose.label]: next }));
      onDosesChange?.(
        scheduled.map((item, i) =>
          i === index ? { ...item, hour: next } : item,
        ),
      );
    }
  };
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.23, ease: EASE_OUT };
  const bed = clampHour(bedtime);
  const position = (time: number) =>
    `${(xFor(clampHour(time)) * 100) / WIDTH}%`;

  return (
    <section
      aria-label="Caffeine trace"
      className={cn(
        "dark w-full max-w-[31rem] rounded-2xl border border-border bg-smooth-100 p-4 font-mono text-foreground sm:p-5",
        className,
      )}
    >
      <div className="text-sm uppercase tracking-wide">Caffeine</div>
      <div className="mt-1 text-[0.66rem] text-muted-foreground uppercase">
        {sorted.length} doses ·{" "}
        {sorted.reduce((sum, dose) => sum + dose.amount, 0)} mg · Half-life{" "}
        {HALF_LIFE}h
      </div>
      <div className="mx-3 mt-4 sm:mx-5">
        {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: The plot supports keyboard and pointer scrubbing. */}
        <section
          aria-label="Curve timeline"
          className="focus-ring relative touch-pan-y rounded-md outline-none"
          data-caffeine-plot=""
          ref={track}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              setHour((value) =>
                clampHour(
                  (value ?? bed) + (event.key === "ArrowLeft" ? -0.5 : 0.5),
                ),
              );
            } else if (event.key === "Escape") {
              setHour(null);
            }
          }}
          onPointerLeave={() => setHour(null)}
          onPointerMove={(event) => {
            if (grab.current) {
              return;
            }
            const rect = event.currentTarget.getBoundingClientRect();
            setHour(
              clampHour(
                FIRST + SPAN * ((event.clientX - rect.left) / rect.width),
              ),
            );
          }}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: A single keyboard stop for the timeline.
          tabIndex={0}
        >
          <svg
            aria-hidden="true"
            className="block w-full overflow-visible"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          >
            <path
              className="stroke-border"
              d={`M0 ${FLOOR}H${WIDTH}M0 ${yFor(50)}H${WIDTH}`}
              strokeDasharray="2 3"
            />
            <g className="fill-foreground">
              {tones.map((path, i) =>
                path ? <path d={path} fillOpacity={i / 10} key={path} /> : null,
              )}
            </g>
            {accents.map((levels, i) => (
              <motion.g
                animate={{ opacity: active === i ? 1 : 0 }}
                className="fill-blue-ink"
                initial={false}
                key={sorted[i]?.label}
                transition={transition}
              >
                {levels.map((path, level) =>
                  path ? (
                    <path
                      d={path}
                      fillOpacity={0.28 + level * 0.24}
                      key={path}
                    />
                  ) : null,
                )}
                <path
                  className="stroke-blue-ink/60"
                  d={`M${xFor(scheduled[i]?.hour ?? FIRST)} ${FLOOR}v-44`}
                  strokeDasharray="2 3"
                />
              </motion.g>
            ))}
            <path
              className="stroke-foreground/30"
              d={`M${xFor(bed)} 19V${FLOOR}`}
            />
            <path
              className="stroke-foreground/25"
              d={`M${xFor(crest)} 30V${yFor(amount(crest)) - 4}`}
              strokeDasharray="2 3"
            />
            {hour === null ? null : (
              <circle
                className="fill-foreground"
                cx={xFor(hour)}
                cy={yFor(amount(hour))}
                r={2.7}
              />
            )}
          </svg>
          <div
            className="pointer-events-none absolute top-0 text-[0.61rem] leading-tight"
            style={{
              left: position(bed),
              transform: bed >= 22 ? "translateX(-104%)" : undefined,
            }}
          >
            <div className="whitespace-nowrap">Bed {clock(bed)}</div>
            <div className="whitespace-nowrap text-muted-foreground">
              {mg(amount(bed))} mg remaining
            </div>
          </div>
          {hour === null ? null : (
            <output
              className="pointer-events-none absolute whitespace-nowrap rounded-md bg-card px-1.5 py-0.5 text-[0.62rem]"
              style={{
                left: position(hour),
                top: `${(yFor(amount(hour)) * 100) / HEIGHT}%`,
                transform:
                  hour > 22 ? "translate(-100%, -100%)" : "translateY(-100%)",
              }}
            >
              {clock(hour)} · {mg(amount(hour))} mg
            </output>
          )}
          {scheduled.map((dose, i) => (
            <button
              aria-label={dose.label}
              aria-pressed={active === i}
              className="focus-ring absolute bottom-0 z-10 grid size-10 -translate-x-1/2 translate-y-1/4 cursor-ew-resize touch-none place-items-center rounded-lg outline-none"
              data-caffeine-dose={i}
              data-dose-hour={dose.hour}
              key={dose.label}
              onBlur={() => setHovered(null)}
              onClick={(event) => {
                if (!event.detail) {
                  setPicked(picked === i ? null : i);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                  event.stopPropagation();
                  event.preventDefault();
                  reschedule(
                    i,
                    clampHour(
                      dose.hour + (event.key === "ArrowLeft" ? -0.25 : 0.25),
                    ),
                  );
                }
              }}
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0) {
                  return;
                }
                event.currentTarget.setPointerCapture(event.pointerId);
                grab.current = {
                  hour: dose.hour,
                  index: i,
                  pointer: event.pointerId,
                  start: event.clientX,
                };
                setHour(null);
              }}
              onPointerMove={(event) => {
                const state = grab.current;
                const width = track.current?.getBoundingClientRect().width;
                if (state?.pointer !== event.pointerId || !width) {
                  return;
                }
                const dx = event.clientX - state.start;
                if (Math.abs(dx) >= 3 || draft) {
                  const time =
                    Math.round((state.hour + (dx * SPAN) / width) * 60) / 60;
                  setDraft({ hour: clampHour(time), index: state.index });
                }
              }}
              onPointerUp={() => {
                grab.current = null;
                if (draft) {
                  reschedule(draft.index, draft.hour);
                  setPicked(i);
                  setDraft(null);
                }
              }}
              onLostPointerCapture={() => {
                grab.current = null;
                setDraft(null);
              }}
              onFocus={() => setHovered(i)}
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
              style={{ left: position(dose.hour) }}
              type="button"
            >
              <span
                className={cn(
                  "block size-2 rounded-full bg-foreground/85",
                  i === active &&
                    "bg-blue-ink shadow-[0_0_10px_var(--color-blue-ink)]",
                )}
              />
            </button>
          ))}
        </section>
        <div
          aria-hidden="true"
          className="flex justify-between text-[0.59rem] text-muted-foreground"
        >
          {ticks.map((tick) => (
            <span key={tick}>{clock(tick).slice(0, 2)}</span>
          ))}
        </div>
      </div>
      <div className="mt-4 flex min-h-4 justify-between gap-2 text-[0.61rem] text-muted-foreground uppercase">
        <span>
          Peak {mg(amount(crest))} mg · {clock(crest)}
        </span>
        {selected ? (
          <span className="text-blue-ink">
            {clock(selected.hour)} · {selected.amount} mg
          </span>
        ) : null}
      </div>
    </section>
  );
}
