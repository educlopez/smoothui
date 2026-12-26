"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { type Ink, paintFunnel, readFunnelInk } from "./light-field";

export interface FunnelGroup {
  counts: readonly number[];
  id: string;
  label: string;
}
export interface StreamFunnelProps {
  className?: string;
  groups: readonly FunnelGroup[];
  stages: readonly string[];
}
const colors = [
  "--color-brand",
  "--color-info",
  "--color-success",
  "--color-warning",
];
const at = (values: readonly number[], i: number) =>
  Math.max(0, values[i] ?? 0);
const format = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
export default function StreamFunnel({
  className,
  groups,
  stages,
}: StreamFunnelProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const [chosen, setChosen] = useState(0);
  const [hover, setHover] = useState<number>();
  const [display, setDisplay] = useState(() => groups[0]?.counts ?? []);
  const current = useRef(display);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tween = useRef(0);
  const group = groups[chosen] ?? groups[0];
  const color = colors[chosen % colors.length];
  const end = at(display, stages.length - 1);
  const first = at(display, 0);
  const ratio = first > 0 ? end / first : 0;
  const lighting = useRef({ color, hover, waveAt: -1 });
  const redrawStill = useRef<() => void>(undefined);
  useEffect(() => {
    lighting.current = { color, hover, waveAt: lighting.current.waveAt };
  }, [color, hover]);

  useEffect(() => {
    if (!group) {
      return;
    }
    if (reduced) {
      current.current = group.counts;
      setDisplay(group.counts);
      return;
    }
    lighting.current.waveAt = performance.now();
    const from = current.current,
      start = performance.now();
    const tick = (ts: number) => {
      const a = Math.min(1, (ts - start) / 380),
        t = 1 - (1 - a) ** 3;
      const v = group.counts.map((n, i) => at(from, i) + (n - at(from, i)) * t);
      current.current = v;
      setDisplay(v);
      if (a < 1) {
        tween.current = requestAnimationFrame(tick);
      }
    };
    tween.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(tween.current);
  }, [group, reduced]);
  const base = first || 1;
  const top = display.map((x) => 55 - (Math.max(0, x) / base) ** 1.16 * 43);
  const steps = Math.max(1, top.length - 1);
  const strand = (factor: number) => {
    let d = "";
    for (let i = 0; i < top.length; i++) {
      const x = (i / steps) * 360 + 12,
        y = 55 - (55 - top[i]) * factor;
      if (!i) {
        d = `M${x},${y}`;
        continue;
      }
      const px = ((i - 1) / steps) * 360 + 12,
        py = 55 - (55 - top[i - 1]) * factor;
      d += ` C${(px + x) / 2},${py} ${(px + x) / 2},${y} ${x},${y}`;
    }
    return d;
  };
  const available = Boolean(group && stages.length);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    const swatch = document.createElement("canvas");
    swatch.width = 1;
    swatch.height = 1;
    const inkCtx = swatch.getContext("2d", { willReadFrequently: true });
    if (!(el && ctx && inkCtx && available)) {
      return;
    }
    const ink = (token: string) => {
      const style = getComputedStyle(el);
      return readFunnelInk(
        inkCtx,
        style.getPropertyValue(token).trim() || style.color,
      );
    };
    let frame = 0;
    let previous = "";
    let tint: Ink = ink(lighting.current.color);
    let next = tint;
    const warm = ink("--color-warning");
    const pearl = ink("--color-popover-foreground");
    let field: ImageData | undefined;
    const start = performance.now();

    function paint(now: number) {
      if (!(el && ctx)) {
        return;
      }
      const w = Math.max(1, Math.min(340, Math.round(el.clientWidth / 1.55)));
      const h = Math.max(1, Math.round(el.clientHeight / 1.55));
      if (!field || el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
        field = ctx.createImageData(w, h);
      }
      const { color: token, hover: focus, waveAt } = lighting.current;
      if (token !== previous) {
        previous = token;
        next = ink(token);
      }
      const speed = reduced ? 1 : 0.15;
      tint = [
        tint[0] + (next[0] - tint[0]) * speed,
        tint[1] + (next[1] - tint[1]) * speed,
        tint[2] + (next[2] - tint[2]) * speed,
      ];
      const seconds = reduced ? 0 : (now - start) / 1000;
      const timeSinceChange =
        waveAt < 0 ? Number.POSITIVE_INFINITY : (now - waveAt) / 1000;
      let wave = ((seconds / 2.8) % 1) * 1.45 - 0.23;
      if (reduced) {
        wave = 0.42;
      } else if (timeSinceChange < 1.42) {
        wave = timeSinceChange * 0.97 - 0.18;
      }
      paintFunnel(
        field,
        current.current,
        tint,
        warm,
        pearl,
        seconds,
        wave,
        focus,
      );
      ctx.putImageData(field, 0, 0);
      if (!reduced) {
        frame = requestAnimationFrame(paint);
      }
    }
    const redraw = () => paint(performance.now());
    if (reduced) {
      redrawStill.current = redraw;
      redraw();
    } else {
      frame = requestAnimationFrame(paint);
    }
    const observer = reduced ? new ResizeObserver(redraw) : undefined;
    observer?.observe(el);
    return () => {
      redrawStill.current = undefined;
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [available, reduced]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: palette, focus and data are explicit invalidations for a still render.
  useEffect(() => {
    if (reduced) {
      redrawStill.current?.();
    }
  }, [color, display, hover, reduced]);
  if (!(group && stages.length)) {
    return null;
  }
  return (
    <div
      className={cn(
        "overlay-surface w-full max-w-[39rem] rounded-(--sui-panel-radius) border border-border bg-popover p-4 text-popover-foreground",
        className,
      )}
      data-stream-funnel={group.id}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-sm">Patient flow</p>
        <fieldset className="flex flex-wrap gap-1">
          <legend className="sr-only">Department</legend>
          {groups.map((item, i) => (
            <button
              aria-pressed={i === chosen}
              className="focus-ring state-transition min-h-9 pointer-coarse:min-h-(--sui-control) pointer-coarse:min-w-(--sui-control) rounded-lg px-2 text-muted-foreground text-xs outline-none hover:bg-muted aria-pressed:bg-muted aria-pressed:text-foreground"
              key={item.id}
              onClick={() => setChosen(i)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-1">
        {stages.map((stage, i) => (
          <button
            aria-label={`${stage}: ${format.format(at(display, i))}`}
            className={cn(
              "focus-ring rounded-md p-1 text-left outline-none",
              hover === i && "bg-muted",
            )}
            key={stage}
            onBlur={() => setHover(undefined)}
            onFocus={() => setHover(i)}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(undefined)}
            type="button"
          >
            <span className="block text-muted-foreground text-xs">{stage}</span>
            <span className="font-semibold text-sm tabular-nums">
              {format.format(at(display, i))}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1">
        <div className="relative h-28 min-w-0 flex-1">
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full"
            preserveAspectRatio="none"
            viewBox="0 0 384 110"
          >
            <defs>
              <linearGradient id={id}>
                <stop stopColor={`var(${color})`} />
                <stop offset="1" stopColor="var(--color-warning)" />
              </linearGradient>
            </defs>
            <path
              d={`M${top.map((y, i) => `${(i / steps) * 360 + 12},${y}`).join(" L")} L${top
                .slice()
                .reverse()
                .map((y, i) => `${((steps - i) / steps) * 360 + 12},${110 - y}`)
                .join(" L")} Z`}
              fill={`url(#${id})`}
              opacity=".12"
            />
            {[-1, -0.77, -0.49, -0.23, 0, 0.23, 0.49, 0.77, 1].map((f) => (
              <path
                d={strand(f)}
                fill="none"
                key={f}
                opacity={Math.abs(f) === 1 ? 0.71 : 0.33}
                stroke={`url(#${id})`}
                strokeWidth="1.25"
              />
            ))}
            {top.map((y, i) => (
              <path
                d={`M${(i / steps) * 360 + 12},${y} V${110 - y}`}
                key={stages[i]}
                opacity={hover === i ? 0.7 : 0.16}
                stroke="currentColor"
                strokeWidth="1"
              />
            ))}
          </svg>
          <canvas
            className="pointer-events-none absolute inset-0 size-full [image-rendering:pixelated]"
            data-funnel-dither=""
            ref={canvas}
          />
        </div>
        <output
          aria-label="Recovery rate"
          className="font-semibold text-xl tabular-nums"
        >
          {(ratio * 100).toFixed(1)}%
        </output>
      </div>
    </div>
  );
}
