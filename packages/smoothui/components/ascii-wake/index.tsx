"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";

type WakePattern = "type" | "grain" | "wire";
export interface AsciiWakeProps {
  children?: ReactNode;
  className?: string;
  pattern?: WakePattern;
}
const glyphs = {
  grain: ".,:;o",
  type: ".,:;+=%@",
  wire: ".:-=+*#",
};
const STEP = 10;
const LIFE = 620;
interface Stamp {
  speed: number;
  when: number;
  x: number;
  y: number;
}

export default function AsciiWake({
  children,
  className,
  pattern = "type",
}: AsciiWakeProps) {
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const host = root.current,
      canvas = surface.current;
    const context = canvas?.getContext("2d");
    if (!(host && canvas && context) || reduced) {
      return;
    }
    let width = 0,
      height = 0,
      frame = 0;
    let last: Stamp | undefined;
    let stamps: Stamp[] = [];
    let lastDraw = 0;
    const characters = glyphs[pattern];
    function paint(now: number) {
      frame = 0;
      if (!context) {
        return;
      }
      if (now - lastDraw < 26) {
        frame = requestAnimationFrame(paint);
        return;
      }
      lastDraw = now;
      stamps = stamps.filter((mark) => now - mark.when < LIFE);
      context.clearRect(0, 0, width, height);
      const cells = new Map<number, number>();
      const columns = Math.ceil(width / STEP);
      for (const point of stamps) {
        const life = Math.max(0, 1 - (now - point.when) / LIFE);
        const size = 27 + Math.min(point.speed * 13, 30) + (1 - life) * 13;
        for (
          let x = Math.max(0, Math.floor((point.x - size) / STEP));
          x < Math.min(columns, Math.ceil((point.x + size) / STEP));
          x += 1
        ) {
          for (
            let y = Math.max(0, Math.floor((point.y - size) / STEP));
            y <
            Math.min(
              Math.ceil(height / STEP),
              Math.ceil((point.y + size) / STEP),
            );
            y += 1
          ) {
            const distance = Math.hypot(x * STEP - point.x, y * STEP - point.y);
            if (distance >= size) {
              continue;
            }
            const key = y * columns + x;
            const fall = life * (1 - distance / size) ** 1.25;
            cells.set(key, Math.max(cells.get(key) ?? 0, fall));
          }
        }
      }
      for (const [at, density] of cells) {
        const noise =
          Math.floor(
            ((at * 1_664_525 + 1_013_904_223) % 4_294_967_296) / 16_777_216,
          ) / 255;
        const value = density * (0.86 + noise * 0.14);
        if (value < 0.04) {
          continue;
        }
        context.globalAlpha = Math.min(0.86, value * 0.8);
        const character =
          characters[
            Math.min(
              characters.length - 1,
              Math.floor(value * characters.length),
            )
          ];
        context.fillText(
          character ?? ".",
          (at % columns) * STEP,
          Math.floor(at / columns) * STEP,
        );
      }
      if (stamps.length) {
        frame = requestAnimationFrame(paint);
      }
    }

    function measure() {
      if (!(host && canvas && context)) {
        return;
      }
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = host.clientWidth;
      height = host.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.fillStyle = getComputedStyle(canvas).color;
      context.font = "9px ui-monospace, monospace";
    }
    function track(event: PointerEvent) {
      if (!host || event.pointerType === "touch") {
        return;
      }
      const { left, top } = host.getBoundingClientRect();
      const when = performance.now(),
        x = event.clientX - left,
        y = event.clientY - top;
      const previous = last;
      const distance = previous
        ? Math.hypot(previous.x - x, previous.y - y)
        : 0;
      const speed = previous ? distance / Math.max(8, when - previous.when) : 0;
      const steps = previous
        ? Math.min(7, Math.max(1, Math.floor(distance / 9)))
        : 1;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        stamps.push({
          speed,
          when,
          x: previous ? previous.x + (x - previous.x) * t : x,
          y: previous ? previous.y + (y - previous.y) * t : y,
        });
      }
      if (stamps.length > 58) {
        stamps = stamps.slice(-58);
      }
      last = { speed, when, x, y };
      if (!frame) {
        frame = requestAnimationFrame(paint);
      }
    }
    function leave() {
      last = undefined;
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(host);
    host.addEventListener("pointermove", track);
    host.addEventListener("pointerleave", leave);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", track);
      host.removeEventListener("pointerleave", leave);
      context.clearRect(0, 0, width, height);
    };
  }, [pattern, reduced]);
  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      data-ascii-wake=""
      ref={root}
    >
      <canvas
        inert
        className="pointer-events-none absolute inset-0 size-full text-current"
        ref={surface}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
