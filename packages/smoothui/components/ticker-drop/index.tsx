"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface TickerSeries {
  id: string;
  ink: string;
  label: string;
  logo?: string;
  mark: string;
  values: readonly number[];
}

export interface TickerDropProps {
  className?: string;
  initial?: readonly string[];
  onSeriesChange?: (ids: string[]) => void;
  series: readonly TickerSeries[];
}

interface Drag {
  fromPlot: boolean;
  id: string;
  over: boolean;
  pointer: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
}

function Mark({ item }: { item: TickerSeries }) {
  if (!item.logo) {
    return <>{item.mark}</>;
  }
  return (
    <img
      alt=""
      className="size-[58%] object-contain"
      draggable={false}
      height={24}
      src={item.logo}
      width={24}
    />
  );
}

const length = 320;
const trackLength = 306;
const height = 152;

export default function TickerDrop({
  series,
  initial,
  className,
  onSeriesChange,
}: TickerDropProps) {
  const [picked, setPicked] = useState(
    initial ?? series.slice(0, 2).map((item) => item.id),
  );
  const [atRest] = useState(() => new Set(picked));
  const [puff, setPuff] = useState<Drag | null>(null);
  const [gesture, setGesture] = useState<Drag | null>(null);
  const [sample, setSample] = useState<number | null>(null);
  const dragging = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const root = useRef<HTMLElement>(null);
  const plot = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const visible = series.filter(
    (item) =>
      (picked.includes(item.id) &&
        !(gesture?.fromPlot && !gesture.over && item.id === gesture.id)) ||
      (gesture?.over && item.id === gesture.id),
  );
  const count = Math.max(2, ...series.map((item) => item.values.length));
  const values = series.flatMap((item) => [...item.values]);
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const scale = (value: number) =>
    height - 12 - ((value - min) / (max - min)) * (height - 24);
  const commit = (id: string) => {
    if (!picked.includes(id)) {
      const next = [...picked, id];
      setPicked(next);
      onSeriesChange?.(next);
    }
  };

  const remove = (id: string) => {
    const next = picked.filter((key) => key !== id);
    setPicked(next);
    onSeriesChange?.(next);
  };

  const locate = (
    event: PointerEvent<HTMLElement>,
    draft: Pick<Drag, "id" | "fromPlot" | "startX" | "startY">,
  ): Drag | null => {
    const area = plot.current?.getBoundingClientRect();
    const box = root.current?.getBoundingClientRect();
    if (!(area && box)) {
      return null;
    }
    const { clientX: x, clientY: y } = event;
    return {
      ...draft,
      over:
        x >= area.left && x <= area.right && y >= area.top && y <= area.bottom,
      pointer: event.pointerId,
      x: x - box.left,
      y: y - box.top,
    };
  };
  const cancel = () => {
    dragging.current = null;
    setGesture(null);
  };
  const bindDrag = (id: string, fromPlot: boolean) => ({
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      if (event.detail > 0 && suppressClick.current) {
        suppressClick.current = false;
        return;
      }
      if (fromPlot) {
        remove(id);
      } else {
        commit(id);
      }
    },
    onLostPointerCapture: cancel,
    onPointerCancel: cancel,
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || !event.isPrimary) {
        return;
      }
      suppressClick.current = false;
      const next = locate(event, {
        fromPlot,
        id,
        startX: event.clientX,
        startY: event.clientY,
      });
      if (next) {
        dragging.current = next;
        setPuff(null);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const { current: drag } = dragging;
      if (drag?.pointer !== event.pointerId) {
        return;
      }
      if (
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >=
        5
      ) {
        suppressClick.current = true;
        setGesture(locate(event, drag));
      }
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const { current: drag } = dragging;
      if (drag?.pointer !== event.pointerId) {
        return;
      }
      const next = locate(event, drag);
      if (
        next &&
        Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >=
          5
      ) {
        suppressClick.current = true;
        if (fromPlot && !next.over) {
          remove(id);
          if (!reduced) {
            setPuff(next);
          }
        } else if (!fromPlot && next.over) {
          commit(id);
        }
      }
      cancel();
    },
  });
  const glyph = series.find((item) => item.id === gesture?.id);

  return (
    <section
      aria-label="Compare series"
      className={cn(
        "relative w-full max-w-[25rem] rounded-3xl border border-border bg-card p-5 sm:p-6",
        className,
      )}
      ref={root}
    >
      <div className="font-semibold text-sm tracking-tight">
        Compare markets
      </div>
      <div className="mb-4 text-muted-foreground text-xs [@media(max-height:400px)]:mb-2">
        Illustrative 30-day performance
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: The named plot has keyboard equivalents for scrubbing. */}
      <section
        aria-label="Timeline. Use left and right arrow keys to inspect dates."
        className="focus-ring relative touch-pan-y rounded-lg outline-none"
        data-ticker-plot=""
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setSample((n) =>
              Math.min(
                count - 1,
                Math.max(
                  0,
                  (n ?? count - 1) + (event.key === "ArrowLeft" ? -1 : 1),
                ),
              ),
            );
          } else if (event.key === "Escape") {
            setSample(null);
          }
        }}
        onPointerLeave={() => setSample(null)}
        onPointerMove={(event) => {
          if (!dragging.current) {
            const box = event.currentTarget.getBoundingClientRect();
            setSample(
              Math.max(
                0,
                Math.min(
                  count - 1,
                  Math.round(
                    ((event.clientX - box.left) / box.width) * (count - 1),
                  ),
                ),
              ),
            );
          }
        }}
        ref={plot}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: A single focus stop for the timeline.
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="block h-auto w-full overflow-visible [@media(max-height:400px)]:h-28"
          preserveAspectRatio="none"
          viewBox={`0 0 ${length} ${height}`}
        >
          {[24, 58, 92, 126].map((y) => (
            <path
              className="stroke-border"
              d={`M0 ${y}H${length}`}
              key={y}
              strokeDasharray="2 3"
            />
          ))}
          {visible.map((item) => (
            <motion.path
              animate={{ pathLength: 1 }}
              d={item.values
                .map(
                  (n, i) =>
                    `${i ? "L" : "M"}${(i * trackLength) / (count - 1)},${scale(n)}`,
                )
                .join(" ")}
              fill="none"
              initial={
                reduced || atRest.has(item.id) ? false : { pathLength: 0 }
              }
              key={item.id}
              stroke={item.ink}
              strokeLinecap="round"
              strokeWidth="1.7"
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.4, ease: EASE_OUT }
              }
            />
          ))}
          {visible.map((item) => {
            const last = item.values.at(-1);
            if (last === undefined || !item.logo) {
              return null;
            }
            const y = scale(last);
            const x = ((item.values.length - 1) * trackLength) / (count - 1);
            return (
              <g key={`end-${item.id}`} data-ticker-end="">
                <circle
                  className="fill-card stroke-border"
                  cx={x + 7}
                  cy={y}
                  r={8}
                />
                <image
                  height={10}
                  href={item.logo}
                  width={10}
                  x={x + 2}
                  y={y - 5}
                />
              </g>
            );
          })}
          {sample === null ? null : (
            <g>
              <path
                className="stroke-muted-foreground/50"
                d={`M${(sample * trackLength) / (count - 1)} 0V${height}`}
                strokeDasharray="3 4"
              />
              {visible.flatMap((item) =>
                item.values[sample] === undefined
                  ? []
                  : [
                      <circle
                        className="stroke-card"
                        cx={(sample * trackLength) / (count - 1)}
                        cy={scale(item.values[sample])}
                        fill={item.ink}
                        key={item.id}
                        r="4"
                        strokeWidth="1.5"
                      />,
                    ],
              )}
            </g>
          )}
        </svg>
        {series
          .filter((item) => picked.includes(item.id))
          .map((item) => {
            const last = item.values.at(-1);
            if (last === undefined) {
              return null;
            }
            const x =
              ((item.values.length - 1) * trackLength) / (count - 1) + 7;
            return (
              <button
                {...bindDrag(item.id, true)}
                aria-label={`Remove ${item.label}`}
                className="focus-ring -translate-1/2 absolute z-10 pointer-coarse:size-10 size-7 cursor-grab touch-none rounded-full outline-none active:cursor-grabbing"
                data-ticker-remove={item.id}
                key={item.id}
                style={{
                  left: `${(100 * x) / length}%`,
                  top: `${(100 * scale(last)) / height}%`,
                }}
                type="button"
              />
            );
          })}
      </section>
      <ul className="my-3 grid gap-1" aria-live="polite">
        {/* Keep the legend's pointer capture until a removal is committed. */}
        {(gesture?.fromPlot
          ? series.filter((item) => picked.includes(item.id))
          : visible
        ).map((item) => {
          const value = item.values[sample ?? item.values.length - 1];
          return (
            <li
              className={cn(
                "flex pointer-coarse:min-h-(--sui-control) items-center gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs",
                !picked.includes(item.id) &&
                  "border border-input border-dashed",
              )}
              key={item.id}
            >
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-full bg-card font-semibold",
                  item.logo && "dark:bg-smooth-1000",
                )}
                style={{ color: item.ink }}
              >
                {picked.includes(item.id) ? (
                  <button
                    {...bindDrag(item.id, true)}
                    aria-label={`Remove ${item.label} from comparison`}
                    className="focus-ring pointer-coarse:after:-translate-1/2 relative grid size-full cursor-grab touch-none place-items-center rounded-full outline-none pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-(--sui-control) active:cursor-grabbing"
                    type="button"
                  >
                    <Mark item={item} />
                  </button>
                ) : (
                  <Mark item={item} />
                )}
              </span>
              <span className="font-medium">{item.label}</span>
              <span
                className="ml-auto tabular-nums"
                style={{ color: item.ink }}
              >
                {value === undefined
                  ? "—"
                  : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center gap-2 rounded-full bg-muted p-1.5">
        {series.map((item) => (
          <button
            aria-label={`Compare ${item.label}`}
            aria-pressed={picked.includes(item.id)}
            className={cn(
              "focus-ring state-transition grid size-10 shrink-0 cursor-grab touch-none place-items-center rounded-full bg-card font-semibold text-sm outline-none active:cursor-grabbing aria-pressed:shadow-[0_0_0_2px_var(--color-muted),0_0_0_3.5px_var(--color-foreground)]",
              item.logo && "dark:bg-smooth-1000",
            )}
            key={item.id}
            {...bindDrag(item.id, picked.includes(item.id))}
            style={{ color: item.ink }}
            type="button"
          >
            <Mark item={item} />
          </button>
        ))}
      </div>
      {puff ? (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [0.8, 0.58, 0], scale: [0.95, 1.55, 1.95] }}
          className="pointer-events-none absolute top-0 left-0 z-10 size-9 rounded-full border border-foreground/30 bg-muted/60"
          initial={false}
          onAnimationComplete={() => setPuff(null)}
          style={{ x: puff.x - 18, y: puff.y - 18 }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        />
      ) : null}
      {gesture && glyph ? (
        <motion.span
          aria-hidden="true"
          animate={{ rotate: -9, scale: 1.12 }}
          initial={reduced ? false : { rotate: 0, scale: 0.96 }}
          transition={
            reduced ? DURATION_INSTANT : { duration: 0.22, ease: EASE_OUT }
          }
          className={cn(
            "pointer-events-none absolute top-0 left-0 z-10 grid size-11 place-items-center rounded-full border border-border bg-card font-semibold shadow-[0_17px_28px_var(--color-btn-drop),0_3px_6px_var(--color-btn-drop)]",
            glyph.logo && "dark:bg-smooth-1000",
          )}
          style={{ color: glyph.ink, x: gesture.x - 22, y: gesture.y - 22 }}
        >
          <Mark item={glyph} />
        </motion.span>
      ) : null}
    </section>
  );
}
