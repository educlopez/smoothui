"use client";

import { useEffect, useRef } from "react";
import type { AllocationSegment } from "./index";

const size = 206;
const half = size / 2;
const tau = Math.PI * 2;
const tokenColor = /^var\((--[^)]+)\)$/;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const pixels = Array.from({ length: size * size }, (_, i) => {
  const x = (i % size) - half;
  const y = Math.floor(i / size) - half;
  const r = Math.hypot(x, y);
  if (r < 47 || r > 98) {
    return null;
  }
  return {
    angle: ((Math.atan2(y, x) + Math.PI / 2 + tau) % tau) / tau,
    r,
    texture: (Math.floor(((i + 1) * 0x4_5d_9f_3b) / 1024) % 1024) / 1024,
    x,
    y,
  };
});

export default function HaloField({
  active,
  reduced,
  segments,
  total,
}: {
  active: number;
  reduced: boolean;
  segments: readonly AllocationSegment[];
  total: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(active);
  const weights = useRef<number[]>([]);
  const staticTarget = reduced ? active : undefined;

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && ctx)) {
      return;
    }
    const palette = document.createElement("canvas");
    palette.width = segments.length || 1;
    palette.height = 1;
    const picker = palette.getContext("2d");
    if (!picker) {
      return;
    }
    const css = getComputedStyle(canvas);
    let elapsed = 0;
    const sectors = segments.map((segment, i) => {
      const match = tokenColor.exec(segment.ink);
      picker.fillStyle = match
        ? css.getPropertyValue(match[1] ?? "").trim()
        : segment.ink;
      picker.fillRect(i, 0, 1, 1);
      const start = elapsed;
      elapsed += Math.max(0, segment.value) / (total || 1);
      return { end: elapsed - 0.012, start };
    });
    const rgb = picker.getImageData(0, 0, palette.width, 1).data;
    const lookup = pixels.map((pixel) =>
      pixel
        ? sectors.findIndex(
            (sector) => pixel.angle >= sector.start && pixel.angle < sector.end,
          )
        : -1,
    );
    const img = ctx.createImageData(size, size);
    let frame = 0;
    let visible = true;
    let last = Number.NEGATIVE_INFINITY;

    const draw = (now: number) => {
      if (visible && now - last >= 29) {
        last = now;
        const t = reduced ? 0 : now * 0.001;
        for (const [i] of sectors.entries()) {
          const aim = i === (staticTarget ?? target.current) ? 1 : 0.15;
          const previous = weights.current[i] ?? aim;
          weights.current[i] = reduced
            ? aim
            : previous + (aim - previous) * 0.17;
        }
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          const sector = lookup[i] ?? -1;
          if (!p || sector < 0) {
            continue;
          }
          const weight = weights.current[sector] ?? 0;
          const d = Math.abs(p.r - 72);
          const edge = 1 - smoothstep(10, 14, d);
          const wake = Math.sin(p.x * 0.095 + p.y * 0.06 + t * 1.15);
          const flow =
            Math.sin(0.27 * p.x - 0.18 * p.y + wake * 2.9 + t * 1.9) *
            Math.cos(p.y * 0.22 + p.x * 0.13 + wake * 2.1 - t * 1.25);
          const filaments = smoothstep(0.42, 0.95, flow * 0.85 + wake * 0.32);
          const bright = smoothstep(0.7, 1, filaments) * 0.78;
          const glow = Math.exp(-d / 6.3) * weight * (0.25 + 0.75 * filaments);
          const pixel = i * 4;
          for (let c = 0; c < 3; c++) {
            img.data[pixel + c] =
              (rgb[sector * 4 + c] ?? 0) * (0.7 + filaments * 0.56) +
              bright * 220;
          }
          img.data[pixel + 3] =
            255 *
            Math.min(
              1,
              weight * edge * (0.18 + filaments * 0.73 + p.texture * 0.12) +
                glow * 0.63,
            );
        }
        ctx.putImageData(img, 0, 0);
      }
      if (!reduced && visible) {
        frame = requestAnimationFrame(draw);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      const next = entry?.isIntersecting ?? false;
      if (next !== visible) {
        cancelAnimationFrame(frame);
        visible = next;
        if (visible) {
          draw(performance.now());
        }
      }
    });
    observer.observe(canvas);
    draw(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reduced, segments, staticTarget, total]);

  return (
    <canvas
      inert
      className="pointer-events-none absolute inset-0 size-full"
      height={size}
      ref={ref}
      width={size}
    />
  );
}
