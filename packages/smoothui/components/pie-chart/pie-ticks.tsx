"use client";

import { chartColorVar } from "@repo/smoothui/components/chart";
import {
  hoverTransition,
  polarPoint,
} from "@repo/smoothui/components/polar-chart";
import { motion as m, useReducedMotion } from "motion/react";
import * as React from "react";
import { usePie } from "./pie-context";

export interface PieTicksProps {
  /** Take part in the chart's reveal (the ticks light up around the ring). Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Ticks around the full sweep, shared across slices. Defaults to 96. */
  count?: number;
  /** Opacity of the other slices while one is active. Defaults to 0.3. */
  fadedOpacity?: number;
  /** `slice` extends every tick of the active slice; `tick` extends the tick under the pointer. Defaults to `slice`. */
  hoverEffect?: "slice" | "tick";
  /** How far the active slice's ticks extend, in pixels. Defaults to the chart's `hoverOffset`. */
  hoverOffset?: number;
  lineCap?: "round" | "butt";
  /** Empty tick slots between slices. Defaults to 1. */
  sliceGap?: number;
  /** Tick stroke width in pixels. Defaults to 2.5. */
  strokeWidth?: number;
  /** In `tick` mode, how far the tick under the pointer extends. Defaults to 2.2 × `hoverOffset`. */
  tickHoverOffset?: number;
}

/** Ticks per slice by largest remainder, so they always add up to the available slots. */
function allocate(values: number[], slots: number): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0 || slots <= 0) {
    return values.map(() => 0);
  }
  const raw = values.map((v) => (v / total) * slots);
  const base = raw.map(Math.floor);
  let left = slots - base.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, rest: r - Math.floor(r) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { i } of order) {
    if (left <= 0) {
      break;
    }
    base[i] += 1;
    left -= 1;
  }
  return base;
}

/** Draws the whole pie as a ring of radial ticks, in place of `PieSlice` children. */
/** Opacity of a tick: hidden until the reveal reaches it, faded while another slice is active. */
function tickOpacity(lit: boolean, dimmed: boolean, faded: number): number {
  if (!lit) {
    return 0;
  }
  return dimmed ? faded : 1;
}

export function PieTicks({
  count = 96,
  strokeWidth = 2.5,
  lineCap = "round",
  sliceGap = 1,
  hoverEffect = "slice",
  hoverOffset,
  tickHoverOffset,
  fadedOpacity = 0.3,
  animate = true,
  className,
}: PieTicksProps) {
  const pie = usePie();
  const reducedMotion = useReducedMotion() === true;
  const [pointerTick, setPointerTick] = React.useState<number | null>(null);
  const offset = hoverOffset ?? pie.hoverOffset;
  const tickOffset = tickHoverOffset ?? offset * 2.2;
  const values = pie.data.map((d) => Math.max(0, Number(d.value) || 0));
  const n = values.filter((v) => v > 0).length;
  const gaps = n > 1 ? n * sliceGap : 0;
  const perSlice = allocate(values, Math.max(0, count - gaps));
  const step = (pie.endAngle - pie.startAngle) / Math.max(1, count);
  const outer = pie.radius;
  const inner = Math.max(pie.innerRadius + 4, outer * 0.78);

  const ticks: { slice: number; slot: number }[] = [];
  let slot = 0;
  perSlice.forEach((amount, sliceIndex) => {
    for (let k = 0; k < amount; k += 1) {
      ticks.push({ slice: sliceIndex, slot: slot++ });
    }
    if (amount > 0 && n > 1) {
      slot += sliceGap;
    }
  });

  const lit = animate ? pie.revealProgress * count : count;

  return (
    <g
      data-slot="chart-pie-ticks"
      className={className}
      onPointerLeave={() => setPointerTick(null)}
    >
      {ticks.map((tick, i) => {
        const angle = pie.startAngle + step * (tick.slot + 0.5);
        const activeSlice = pie.activeIndex === tick.slice;
        const dimmed = pie.activeIndex !== null && !activeSlice;
        let extend = 0;
        if (hoverEffect === "slice" && activeSlice) {
          extend = offset;
        }
        if (hoverEffect === "tick" && pointerTick !== null) {
          const distance = Math.abs(pointerTick - i);
          if (distance === 0) {
            extend = tickOffset;
          } else if (distance <= 2) {
            extend = tickOffset * (0.35 / distance);
          }
        }
        const a = polarPoint(angle, inner);
        const b = polarPoint(angle, outer + extend);
        return (
          <m.line
            key={`tick-${tick.slot}`}
            data-mark="pie-tick"
            data-slice={tick.slice}
            x1={a.x}
            y1={a.y}
            initial={false}
            animate={{
              opacity: tickOpacity(tick.slot < lit, dimmed, fadedOpacity),
              x2: b.x,
              y2: b.y,
            }}
            transition={hoverTransition(pie.motion, reducedMotion)}
            stroke={chartColorVar(pie.colorFor(tick.slice), tick.slice)}
            strokeWidth={
              hoverEffect === "tick" && pointerTick === i
                ? strokeWidth * 1.6
                : strokeWidth
            }
            strokeLinecap={lineCap}
            onPointerEnter={
              pie.interactive
                ? () => {
                    setPointerTick(i);
                    pie.setActiveIndex(tick.slice);
                  }
                : undefined
            }
          />
        );
      })}
    </g>
  );
}
