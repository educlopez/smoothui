"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { type SceneProps, sceneTiming } from "./scene-timing";

export const photoEffects = {
  blinds: [9, 1],
  contact: [5, 4],
  curtain: [2, 1],
  domino: [8, 1],
  film: [1, 1],
  mosaic: [6, 5],
  pinwheel: [2, 2],
  ripple: [5, 5],
  scan: [1, 8],
  shutters: [1, 6],
  spiral: [4, 4],
  zipper: [10, 1],
} as const;
type Effect = keyof typeof photoEffects;
export type PhotoTransitionProps = SceneProps &
  Omit<ComponentPropsWithRef<"span">, "children"> & {
    first: string;
    second: string;
    effect?: Effect;
    alt: string;
  };
const fragment = (effect: Effect, col: number, row: number) => {
  const [cols, rows] = photoEffects[effect];
  const u = (col + 0.5) / cols;
  const v = (row + 0.5) / rows;
  const sign = (col + row) % 2 === 0 ? 1 : -1;
  const radius = Math.hypot(u - 0.5, v - 0.5);
  const phase = (row * cols + col) / Math.max(1, cols * rows - 1);
  switch (effect) {
    case "blinds":
      return { phase, to: { opacity: 0, rotateY: 90 } };
    case "contact":
      return {
        phase: (u + v) / 2,
        to: { opacity: 0, rotateX: -85, y: "-24%" },
      };
    case "curtain":
      return { phase: 0, to: { x: col === 0 ? "-51%" : "51%" } };
    case "domino":
      return { phase, to: { opacity: 0, rotate: 18, y: "110%" } };
    case "film":
      return { phase: 0, to: { y: "-101%" } };
    case "mosaic":
      return {
        phase: ((col * 17 + row * 13) % 23) / 22,
        to: { opacity: 0, rotate: sign * 35, scale: 0.95 },
      };
    case "pinwheel":
      return {
        phase: 0,
        to: {
          opacity: 0,
          rotate: sign * 90,
          x: `${(u - 0.5) * 210}%`,
          y: `${(v - 0.5) * 210}%`,
        },
      };
    case "ripple":
      return {
        phase: Math.min(1, radius * 1.7),
        to: { opacity: 0, scale: 1.45 },
      };
    case "scan":
      return { phase, to: { x: "101%" } };
    case "shutters":
      return { phase, to: { opacity: 0, rotateX: 90 } };
    case "spiral":
      return {
        phase: (Math.atan2(v - 0.5, u - 0.5) + Math.PI) / (2 * Math.PI),
        to: { opacity: 0, rotate: 100, scale: 1.3 },
      };
    default:
      return { phase: Math.abs(u - 0.5) * 2, to: { y: `${sign * 101}%` } };
  }
};
const rest = {
  opacity: 1,
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  scale: 1,
  x: "0%",
  y: "0%",
};
const image = (src: string) => `url(${JSON.stringify(src)})`;
export function PhotoTransition({
  active,
  first,
  second,
  alt,
  effect = "zipper",
  playbackRate,
  className,
  ...props
}: PhotoTransitionProps) {
  const { timing } = sceneTiming(useReducedMotion(), playbackRate);
  const [cols, rows] = photoEffects[effect];
  const tiles = Array.from({ length: cols * rows }, (_, i) => ({
    col: i % cols,
    row: Math.floor(i / cols),
  }));
  return (
    <span
      {...props}
      role="img"
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(
        "relative isolate inline-block aspect-[3/2] w-64 max-w-full overflow-hidden rounded-xl bg-muted",
        className,
      )}
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 bg-center bg-cover"
        style={{ backgroundImage: image(second) }}
        initial={false}
        animate={{
          scale: active ? 1 : 1.12,
          y: !active && effect === "film" ? "45%" : "0%",
        }}
        transition={timing(0, true)}
      />
      {tiles.map(({ col, row }) => {
        const { phase, to } = fragment(effect, col, row);
        const left = (col * 100) / cols;
        const top = (row * 100) / rows;
        const right = ((cols - col - 1) * 100) / cols;
        const bottom = ((rows - row - 1) * 100) / rows;
        return (
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 bg-center bg-cover"
            key={`${col}:${row}`}
            initial={false}
            style={{
              backgroundImage: image(first),
              clipPath: `inset(calc(${top}% - 0.5px) calc(${right}% - 0.5px) calc(${bottom}% - 0.5px) calc(${left}% - 0.5px))`,
              transformOrigin: `${left + 50 / cols}% ${top + 50 / rows}%`,
            }}
            animate={active ? { ...rest, ...to } : rest}
            transition={timing(
              active ||
                effect === "film" ||
                effect === "curtain" ||
                effect === "pinwheel"
                ? phase
                : 1 - phase,
              true,
            )}
          />
        );
      })}
    </span>
  );
}
