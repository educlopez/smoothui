"use client";

import { cn } from "@repo/smoothui-utils";
import { Link2, Unlink2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface RatioSize {
  height: number;
  width: number;
}
export interface RatioFrameProps {
  className?: string;
  initial?: RatioSize;
  onSizeChange?: (size: RatioSize) => void;
}

const presets = [
  [1, 1],
  [4, 5],
  [4, 3],
  [3, 4],
  [3, 2],
  [2, 3],
  [16, 9],
  [9, 16],
] as const;
const centerX = 120;
const centerY = 76;
const clamp = (value: number) =>
  Math.min(8192, Math.max(16, Math.round(value)));
const match = (value: number, ratio: number) => Math.abs(value - ratio) < 0.003;
const corners = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

export default function RatioFrame({
  className,
  initial = { height: 1000, width: 800 },
  onSizeChange,
}: RatioFrameProps) {
  const [size, setSize] = useState<RatioSize>({
    height: clamp(initial.height),
    width: clamp(initial.width),
  });
  const [linked, setLinked] = useState(true);
  const [preview, setPreview] = useState<number | null>(null);
  const [editing, setEditing] = useState<{
    axis: keyof RatioSize;
    value: string;
  } | null>(null);
  const drag = useRef<{
    axis: keyof RatioSize;
    at: number;
    size: RatioSize;
    pointer: number;
  } | null>(null);
  const reduced = useReducedMotion();
  const pattern = useId();
  const baseRatio = size.width / size.height;
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.26, ease: EASE_OUT };
  const commit = (next: RatioSize) => {
    setSize(next);
    onSizeChange?.(next);
  };
  const dimensions = (axis: keyof RatioSize, value: number, from = size) => {
    const next = clamp(value);
    const aspect = from.width / from.height;
    if (axis === "width") {
      return {
        height: linked ? clamp(next / aspect) : from.height,
        width: next,
      };
    }
    return { height: next, width: linked ? clamp(next * aspect) : from.width };
  };
  const edited =
    editing && Number.isFinite(Number(editing.value)) && editing.value.trim()
      ? dimensions(editing.axis, Number(editing.value))
      : size;
  const ratio = preview ?? edited.width / edited.height;
  const w = Math.min(104, 63 * ratio);
  const h = Math.min(63, 104 / ratio);
  return (
    <section
      aria-label="Aspect ratio"
      className={cn(
        "dark w-full max-w-[17rem] rounded-2xl border border-border bg-card p-3 text-foreground",
        className,
      )}
    >
      <h3 className="px-1 pb-1 text-muted-foreground text-xs uppercase tracking-wide">
        Aspect ratio
      </h3>
      <svg
        aria-hidden="true"
        className="block h-auto w-full"
        viewBox="0 0 240 152"
        data-ratio-preview={ratio.toFixed(3)}
      >
        <defs>
          <pattern
            height="20"
            id={pattern}
            patternUnits="userSpaceOnUse"
            width="20"
          >
            <path
              className="stroke-border"
              d="M0 20V0H20"
              fill="none"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect
          fill={`url(#${pattern})`}
          height="144"
          rx="8"
          width="224"
          x="8"
          y="4"
        />
        <motion.g
          animate={{ scaleX: w / 104, scaleY: h / 63 }}
          initial={false}
          style={{ transformOrigin: "120px 76px" }}
          transition={transition}
        >
          <rect
            className="fill-foreground/8 stroke-foreground/20"
            height="126"
            rx="5"
            width="208"
            x="16"
            y="13"
          />
        </motion.g>
        {corners.map(([sx, sy]) => (
          <motion.g
            animate={{ x: centerX + sx * w, y: centerY + sy * h }}
            initial={false}
            key={`${sx}/${sy}`}
            transition={transition}
          >
            <path
              className="stroke-foreground"
              d={`M${-sx * 9} 0H${-sx * 4}Q0 0 0 ${-sy * 4}V${-sy * 9}`}
              fill="none"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </motion.g>
        ))}
      </svg>
      <div
        className="grid grid-cols-2 gap-0.5"
        role="group"
        aria-label="Preset ratios"
      >
        {presets.map(([a, b]) => {
          const value = a / b;
          const name = `${a}:${b}`;
          return (
            <button
              aria-pressed={match(baseRatio, value)}
              className={cn(
                "focus-ring state-transition flex min-h-8 pointer-coarse:min-h-(--sui-control) items-center gap-2 rounded-md px-2 text-left font-mono text-xs outline-none hover:bg-muted",
                match(baseRatio, value) && "bg-primary text-primary-foreground",
              )}
              key={name}
              onClick={() =>
                commit({ height: clamp(size.width / value), width: size.width })
              }
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setPreview(value);
                }
              }}
              onPointerLeave={() => setPreview(null)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="grid size-4 place-items-center"
              >
                <span
                  className="rounded-sm border border-current"
                  style={{
                    height: 14 * Math.min(1, 1 / value),
                    width: 14 * Math.min(1, value),
                  }}
                />
              </span>
              {name}
            </button>
          );
        })}
      </div>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-xl bg-muted px-1">
        {(["width", "height"] as const).map((axis) => (
          <div
            className={cn(
              "flex min-w-0 items-center",
              axis === "width"
                ? "col-start-1 row-start-1"
                : "col-start-3 row-start-1",
            )}
            key={axis}
          >
            <button
              aria-label={`Scrub ${axis}`}
              className="focus-ring pointer-coarse:size-(--sui-control) size-9 shrink-0 cursor-ew-resize touch-none rounded-lg text-muted-foreground text-xs outline-none"
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                  return;
                }
                event.preventDefault();
                commit(
                  dimensions(
                    axis,
                    size[axis] + (event.key === "ArrowRight" ? 10 : -10),
                  ),
                );
              }}
              onLostPointerCapture={(event) => {
                if (drag.current?.pointer === event.pointerId) {
                  drag.current = null;
                }
              }}
              onPointerCancel={(event) => {
                const start = drag.current;
                if (start?.pointer === event.pointerId) {
                  drag.current = null;
                  commit(start.size);
                }
              }}
              onPointerDown={(event) => {
                if (event.button !== 0 || !event.isPrimary) {
                  return;
                }
                drag.current = {
                  at: event.clientX,
                  axis,
                  pointer: event.pointerId,
                  size,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const start = drag.current;
                if (start?.pointer === event.pointerId) {
                  commit(
                    dimensions(
                      axis,
                      start.size[axis] +
                        Math.round((event.clientX - start.at) * 3),
                      start.size,
                    ),
                  );
                }
              }}
              type="button"
            >
              {axis === "width" ? "W" : "H"}
            </button>
            <input
              aria-label={axis === "width" ? "Width" : "Height"}
              className="focus-ring min-h-10 w-full min-w-0 rounded-lg font-mono text-base tabular-nums outline-none md:pointer-fine:text-xs"
              inputMode="numeric"
              onBlur={() => {
                if (
                  editing?.axis === axis &&
                  Number.isFinite(Number(editing.value)) &&
                  editing.value.trim()
                ) {
                  commit(dimensions(axis, Number(editing.value)));
                }
                setEditing(null);
              }}
              onChange={(event) =>
                setEditing({ axis, value: event.currentTarget.value })
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              value={editing?.axis === axis ? editing.value : edited[axis]}
            />
          </div>
        ))}
        <button
          aria-label="Lock aspect ratio"
          aria-pressed={linked}
          className="focus-ring col-start-2 row-start-1 grid size-10 place-items-center rounded-lg text-foreground outline-none hover:bg-primary"
          onClick={() => setLinked(!linked)}
          type="button"
        >
          {linked ? (
            <Link2 aria-hidden="true" className="size-4" />
          ) : (
            <Unlink2 aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
    </section>
  );
}
