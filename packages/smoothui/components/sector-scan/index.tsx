"use client";

import { cn } from "@repo/smoothui-utils";
import { RotateCw, Sparkles } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import LiquidMeter from "./liquid-meter";
import {
  paintSectors,
  type ScanPhase,
  type Sector,
  sectorAt,
  sectorSize,
  sectorTokens,
} from "./sector-field";

export type { Sector } from "./sector-field";

export type SectorScanProps = Omit<
  ComponentPropsWithRef<"section">,
  "children"
> & {
  /** Capacity in the same units as each segment. */
  capacity: number;
  items: readonly Sector[];
  unit?: string;
  /** Choose a continuous ribbon or the pixel scan surface. */
  visual?: "cells" | "liquid";
  /** Called after the visual removal finishes. Update the displayed items from your data source. */
  onClear?: (ids: string[]) => void;
};

const toneClasses: Record<Sector["tone"], string> = {
  amber: "bg-amber",
  blue: "bg-blue",
  green: "bg-green",
  pink: "bg-brand",
  rose: "bg-brand-secondary",
  slate: "bg-smooth-600",
};
const motionPreference = "(prefers-reduced-motion: reduce)";
const FIELD_BLEED = 16;
const messages: Record<ScanPhase, string> = {
  clearing: "Clearing caches…",
  ready: "Storage breakdown",
  scanning: "Scanning storage…",
};
const control =
  "focus-ring state-transition inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-current/15 px-3 text-xs outline-none hover:bg-current/10 aria-disabled:cursor-default aria-disabled:opacity-55";
const neutral =
  "bg-smooth-1000 text-smooth-50 dark:bg-smooth-50 dark:text-smooth-1000";

function SectorField({
  items,
  capacity,
  phase,
  progress,
  focus,
}: {
  items: readonly Sector[];
  capacity: number;
  phase: ScanPhase;
  progress: number;
  focus?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useRef<(() => void) | null>(null);
  const latest = useRef({ capacity, focus, items, phase, progress });
  useEffect(() => {
    latest.current = { capacity, focus, items, phase, progress };
    paint.current?.();
  }, [capacity, focus, items, phase, progress]);
  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!(node && context)) {
      return;
    }
    let width = 0;
    let height = 0;
    let colors = {} as Record<Sector["tone"], string>;
    let ink = "";
    let frame = 0;
    let visible = true;
    const draw = (time = 0) => {
      if (width && height && ink) {
        context.clearRect(0, 0, width, height);
        context.save();
        context.translate(0, FIELD_BLEED);
        paintSectors(context, {
          ...latest.current,
          colors,
          height: Math.max(1, height - FIELD_BLEED),
          hoverWave: time / 145,
          ink,
          width,
        });
        context.restore();
      }
    };
    const refresh = (now: number) => {
      draw(now);
      if (
        latest.current.focus &&
        latest.current.phase === "ready" &&
        !document.hidden &&
        visible
      ) {
        frame = requestAnimationFrame(refresh);
      }
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (
        latest.current.focus &&
        latest.current.phase === "ready" &&
        visible &&
        !document.hidden &&
        !window.matchMedia(motionPreference).matches
      ) {
        frame = requestAnimationFrame(refresh);
      } else {
        draw();
      }
    };
    const size = () => {
      ({ width, height } = node.getBoundingClientRect());
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.round(width * dpr);
      node.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const style = getComputedStyle(node);
      colors = Object.fromEntries(
        Object.entries(sectorTokens).map(([name, token]) => [
          name,
          style.getPropertyValue(token).trim(),
        ]),
      ) as typeof colors;
      ({ color: ink } = style);
      update();
    };
    paint.current = update;
    const resize = new ResizeObserver(size);
    resize.observe(node);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    size();
    return () => {
      paint.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      resize.disconnect();
    };
  }, []);
  return (
    <canvas
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(100%+1rem)] w-full"
      data-sector-field=""
      inert
      ref={canvas}
    />
  );
}

export default function SectorScan({
  capacity,
  items,
  unit = "GB",
  visual = "cells",
  onClear,
  className,
  ...props
}: SectorScanProps) {
  const [phase, setPhase] = useState<ScanPhase>("ready");
  const [progress, setProgress] = useState(1);
  const [selection, setSelection] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  const [freed, setFreed] = useState(0);
  const reduced = useReducedMotion();
  const usable = items.filter(
    (item) => item.clearable && sectorSize(item.size) > 0,
  );
  const used = items.reduce((sum, item) => sum + sectorSize(item.size), 0);
  const clearable = usable.reduce(
    (sum, item) => sum + sectorSize(item.size),
    0,
  );
  const total =
    phase === "scanning"
      ? used * progress
      : used - (phase === "clearing" ? clearable * progress : 0);
  const amount = (size: number) => `${sectorSize(size).toFixed(1)} ${unit}`;
  const finish = useRef(onClear);
  const pendingIds = useRef<string[]>([]);
  const pendingSize = useRef(0);
  useEffect(() => {
    finish.current = onClear;
  }, [onClear]);

  useEffect(() => {
    if (phase === "ready") {
      return;
    }
    const duration = phase === "scanning" ? 1880 : 720;
    const start = performance.now();
    let frame = 0;
    let previous = 0;
    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      if (elapsed === 1) {
        if (phase === "clearing") {
          finish.current?.(pendingIds.current);
          setFreed(pendingSize.current);
        }
        setProgress(1);
        setPhase("ready");
        return;
      }
      if (now - previous > 29) {
        previous = now;
        setProgress(phase === "scanning" ? 1 - (1 - elapsed) ** 2 : elapsed);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  function begin(next: "scanning" | "clearing") {
    if (phase !== "ready") {
      return;
    }
    if (next === "clearing") {
      pendingIds.current = usable.map((item) => item.id);
      pendingSize.current = clearable;
    }
    setFreed(0);
    setHovered(undefined);
    setSelection(undefined);
    if (reduced || window.matchMedia(motionPreference).matches) {
      if (next === "clearing") {
        onClear?.(pendingIds.current);
        setFreed(pendingSize.current);
      }
      return;
    }
    setProgress(0);
    setPhase(next);
  }

  return (
    <section
      aria-label="Storage breakdown"
      {...props}
      className={cn(
        neutral,
        "w-full max-w-xl rounded-2xl border border-current/15 p-4 sm:p-5",
        className,
      )}
      data-sector-state={phase}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <output
              className="font-semibold text-2xl tabular-nums tracking-tight sm:text-3xl"
              data-sector-total=""
              aria-live="off"
            >
              {amount(total)}
            </output>
            <span className="text-current/65 text-xs">
              of {amount(capacity)} used
            </span>
          </div>
          <p className="mt-1 text-current/65 text-xs" role="status">
            {phase === "ready" && freed > 0
              ? `Freed ${amount(freed)}`
              : messages[phase]}
          </p>
        </div>
        <button
          aria-disabled={phase !== "ready"}
          className={control}
          onClick={() => begin("scanning")}
          type="button"
        >
          <RotateCw aria-hidden="true" size={14} /> Scan
        </button>
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "relative my-4",
          visual === "liquid"
            ? "h-12"
            : "h-20 rounded-lg border border-current/15 bg-smooth-50/5 dark:bg-smooth-1000/5",
        )}
        data-sector-focus={hovered ?? selection}
        data-sector-meter=""
        onPointerLeave={() => setHovered(undefined)}
        onPointerMove={(event) => {
          if (phase === "ready" && event.pointerType === "mouse") {
            const rect = event.currentTarget.getBoundingClientRect();
            setHovered(
              sectorAt(
                items,
                capacity,
                (event.clientX - rect.left) / Math.max(1, rect.width),
              ),
            );
          }
        }}
      >
        {visual === "liquid" ? (
          <LiquidMeter
            capacity={capacity}
            focus={hovered ?? selection}
            items={items}
            phase={phase}
            progress={progress}
            reduced={reduced}
          />
        ) : (
          <SectorField
            capacity={capacity}
            focus={hovered ?? selection}
            items={items}
            phase={phase}
            progress={progress}
          />
        )}
      </div>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
        {items.map((item, index) => {
          const before = items
            .slice(0, index)
            .reduce((sum, earlier) => sum + sectorSize(earlier.size), 0);
          let visibleSize = sectorSize(item.size);
          if (phase === "scanning") {
            visibleSize = Math.min(
              visibleSize,
              Math.max(0, used * progress - before),
            );
          } else if (phase === "clearing" && item.clearable) {
            visibleSize *= 1 - progress;
          }
          return (
            <button
              aria-label={`${item.label} ${amount(item.size)}`}
              aria-pressed={selection === item.id}
              className="focus-ring state-transition flex min-h-10 min-w-0 items-center gap-2 rounded-md p-1.5 text-start text-xs outline-none hover:bg-smooth-50/10 aria-pressed:bg-smooth-50/10 dark:aria-pressed:bg-smooth-1000/10 dark:hover:bg-smooth-1000/10"
              key={item.id}
              onBlur={() => setHovered(undefined)}
              onClick={() =>
                setSelection((selected) =>
                  selected === item.id ? undefined : item.id,
                )
              }
              onFocus={() => setHovered(item.id)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setHovered(item.id);
                }
              }}
              onPointerLeave={() => setHovered(undefined)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 shrink-0 rounded-sm",
                  toneClasses[item.tone],
                )}
              />
              <span className="truncate">{item.label}</span>
              <span className="ms-auto shrink-0 whitespace-nowrap text-current/65 tabular-nums">
                {amount(visibleSize)}
              </span>
            </button>
          );
        })}
      </div>
      {onClear ? (
        <footer className="mt-4 flex items-center justify-between gap-3 border-current/15 border-t pt-3">
          <span className="text-current/65 text-xs">
            {clearable > 0
              ? `${amount(clearable)} reclaimable`
              : "No removable caches"}
          </span>
          <button
            aria-disabled={phase !== "ready" || clearable === 0}
            className={control}
            onClick={() => {
              if (clearable > 0) {
                begin("clearing");
              }
            }}
            type="button"
          >
            <Sparkles aria-hidden="true" size={14} /> Clear caches
          </button>
        </footer>
      ) : null}
    </section>
  );
}
