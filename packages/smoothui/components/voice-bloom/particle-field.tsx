"use client";

import { type RefObject, useEffect, useRef } from "react";

export type VoiceBloomState = "idle" | "listening" | "processing";

export interface VoicePointer {
  active: boolean;
  x: number;
}

const TAU = Math.PI * 2;
const spacing = 4;
const paletteTokens = [
  "--color-brand-secondary",
  "--color-brand",
  "--color-amber",
  "--color-green",
  "--color-blue",
  "--color-brand-light",
] as const;

const unit = (value: number) =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

interface FieldFrame {
  height: number;
  level: number;
  palette: readonly string[];
  phase: number;
  pointer: number;
  pressure: number;
  processing: boolean;
  width: number;
}

const noise = (i: number, j: number) => {
  const hash = Math.sin(i * 41.19 + j * 79.37) * 43_758.5453;
  return hash - Math.floor(hash);
};

function draw(context: CanvasRenderingContext2D, state: FieldFrame) {
  const {
    width,
    height,
    phase,
    level,
    palette,
    pointer,
    pressure,
    processing,
  } = state;
  context.clearRect(0, 0, width, height);
  if (!(width && height && palette.length)) {
    return;
  }
  const drift = Math.sin(phase * 0.72) * 0.11;
  const light = context.createLinearGradient(0, 0, width, 0);
  for (const [index, color] of palette.entries()) {
    light.addColorStop(unit(index / (palette.length - 1) + drift), color);
  }
  context.fillStyle = light;

  const columns = Math.ceil(width / spacing);
  const rows = Math.ceil(height / spacing);
  const crest = 0.55 + 0.17 * Math.sin(phase * 1.65);
  const working = 0.5 + 0.29 * Math.sin(phase * 0.88);
  for (let i = 0; i < columns; i += 1) {
    const u = (i + 0.5) / columns;
    const edge = Math.sin(u * Math.PI) ** 0.65;
    const carrier = 0.57 + 0.43 * Math.sin(u * 15 - phase * 3.2);
    const wave = Math.exp(-((u - crest) ** 2) * 21);
    const point = Math.exp(-((u - pointer) ** 2) * 230) * pressure;
    const spread = processing
      ? 4 + 13 * Math.exp(-((u - working) ** 2) * 31)
      : 5 + edge * (8 + level * (22 * wave + 16 * carrier));
    const plume = processing ? 0 : point * 42;
    for (let row = 0; row < rows; row += 1) {
      const altitude = (row + 0.44) * spacing;
      const random = noise(i, row);
      const ripple = 0.62 + 0.38 * Math.sin(phase * 4 + random * TAU);
      const density = Math.exp(-((altitude / spread) ** 2) * 1.4);
      const spark =
        plume > altitude && random > 0.68 ? point * ripple * 0.62 : 0;
      const opacity = unit(edge * density * (0.45 + ripple * 0.65) + spark);
      if (opacity < 0.035) {
        continue;
      }
      const dot = 1.05 + density * 1.32 + (spark > 0.15 ? 0.46 : 0);
      context.globalAlpha = opacity;
      context.fillRect(
        (i + (row % 2) * 0.5) * spacing + 0.6,
        height - altitude,
        dot,
        dot,
      );
    }
  }
  context.globalAlpha = 1;
}

export function ParticleField({
  level,
  mode,
  pointer,
  reduced,
}: {
  level: number;
  mode: VoiceBloomState;
  pointer: RefObject<VoicePointer>;
  reduced: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef(unit(level));
  const redraw = useRef<(() => void) | null>(null);
  const phase = useRef(1.7);
  const smooth = useRef(unit(level));

  useEffect(() => {
    input.current = unit(level);
    if (reduced) {
      smooth.current = input.current;
      redraw.current?.();
    }
  }, [level, reduced]);

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!(node && context)) {
      return;
    }
    let width = 0;
    let height = 0;
    let palette: string[] = [];
    let pressure = 0;
    let cursor = 0.56;
    let frame = 0;
    let previous = 0;
    let visible = true;
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const stationary = () => reduced || motionPreference.matches;
    const paint = () => {
      if (mode === "idle") {
        context.clearRect(0, 0, width, height);
        return;
      }
      draw(context, {
        height,
        level: stationary() ? 0.35 : smooth.current,
        palette,
        phase: phase.current,
        pointer: cursor,
        pressure: stationary() ? 0 : pressure,
        processing: mode === "processing",
        width,
      });
    };
    const measure = () => {
      ({ width, height } = node.getBoundingClientRect());
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      node.width = Math.round(width * dpr);
      node.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const styles = getComputedStyle(node);
      const shine = styles.getPropertyValue("--color-on-brand").trim();
      palette = paletteTokens
        .map((token) => styles.getPropertyValue(token).trim())
        .filter(Boolean)
        .map((color) =>
          shine ? `color-mix(in oklab, ${color} 74%, ${shine})` : color,
        );
      paint();
    };
    const tick = (now: number) => {
      const elapsed = now - previous;
      if (elapsed >= 1000 / 40) {
        previous = now;
        const dt = Math.min(elapsed / 1000, 0.05);
        phase.current += dt * (mode === "processing" ? 1.35 : 2);
        const point = pointer.current;
        const target = point.active ? 1 : 0;
        pressure += (target - pressure) * (1 - Math.exp(-dt * 9));
        cursor += (point.x - cursor) * (1 - Math.exp(-dt * 14));
        const rate = input.current > smooth.current ? 21 : 8;
        smooth.current +=
          (input.current - smooth.current) * (1 - Math.exp(-dt * rate));
        paint();
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden && !stationary() && mode !== "idle") {
        frame = requestAnimationFrame(tick);
      } else {
        paint();
      }
    };
    redraw.current = paint;
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(node);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    motionPreference.addEventListener("change", sync);
    sync();
    return () => {
      redraw.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motionPreference.removeEventListener("change", sync);
    };
  }, [mode, pointer, reduced]);

  return (
    <canvas
      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full"
      data-voice-field=""
      inert
      ref={canvas}
    />
  );
}
