"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { type SceneProps, sceneTiming } from "./scene-timing";

export const stackEffects = [
  "deal",
  "dock",
  "fan",
  "float",
  "helix",
  "index",
  "shuffle",
  "terrace",
] as const;
type Effect = (typeof stackEffects)[number];
export type StackTransitionProps = SceneProps &
  Omit<ComponentPropsWithRef<"span">, "children"> & {
    items: readonly [ReactNode, ReactNode, ReactNode];
    effect?: Effect;
    label?: string;
  };
const layerIds = [-1, 0, 1] as const;
const position = (effect: Effect, side: number, active: boolean) => {
  const outer = Math.abs(side);
  const stacked = { rotate: side * 6, x: side * 5, y: side * 5 };
  switch (effect) {
    case "deal":
      return active
        ? { rotate: side * 13, x: side * 54, y: outer * 14 }
        : stacked;
    case "dock":
      return {
        scale: active ? 1.32 - outer * 0.3 : 1,
        x: side * 54,
        y: active ? outer * 3 - 14 : 0,
      };
    case "fan":
      return active
        ? { rotate: side * 28, x: side * 18, y: outer * 3 }
        : { rotate: side * 8, x: side * 5 };
    case "float":
      return active
        ? { rotate: side * 16, x: side * 42, y: -outer * 26 + 10 }
        : { rotate: side * -6, x: side * 20, y: outer * 6 };
    case "helix":
      return active
        ? { rotateY: side * -42, x: side * 54, y: side * -10 }
        : { rotateY: side * 35, x: side * 14 };
    case "index":
      return active ? { x: 0, y: side * 40 } : { x: -side * 5, y: side * 6 };
    case "shuffle":
      return active
        ? { rotate: side * -18, x: -side * 49, y: side * 15 }
        : { rotate: side * 7, x: side * 39, y: -side * 4 };
    default:
      return active
        ? { rotate: -8, rotateX: 45, x: side * 22, y: side * 28 }
        : { rotate: -8, rotateX: 32, x: side * 4, y: side * 6 };
  }
};
export function StackTransition({
  active,
  items,
  effect = "deal",
  label,
  className,
  playbackRate,
  ...props
}: StackTransitionProps) {
  const { timing } = sceneTiming(useReducedMotion(), playbackRate);
  return (
    <span
      {...props}
      className={cn(
        "perspective-dramatic relative inline-grid place-items-center",
        className,
      )}
      role="img"
      aria-label={label}
      aria-hidden={!label}
    >
      {layerIds.map((side) => (
        <motion.span
          key={side}
          className="pointer-events-none col-start-1 row-start-1 inline-grid place-items-center"
          inert
          initial={false}
          style={{
            transformOrigin: effect === "fan" ? "50% 100%" : "50% 50%",
            zIndex: effect === "dock" && side === 0 ? 4 : side + 2,
          }}
          animate={position(effect, side, active)}
          transition={timing((active ? side + 1 : 1 - side) * 0.32, true)}
        >
          {items[side + 1]}
        </motion.span>
      ))}
    </span>
  );
}
