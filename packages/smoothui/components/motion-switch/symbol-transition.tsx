"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION, EASE_OUT } from "../../lib/animation";
import { type SceneProps, sceneTiming } from "./scene-timing";

export const symbolEffects = [
  "burst",
  "chime",
  "comet",
  "confetti",
  "ink",
  "lock",
  "orbit",
  "pulse",
  "spark",
  "stamp",
] as const;
type Effect = (typeof symbolEffects)[number];
export type SymbolTransitionProps = SceneProps &
  Omit<ComponentPropsWithRef<"span">, "children"> & {
    first: ReactNode;
    second: ReactNode;
    effect?: Effect;
  };
const poses = {
  burst: { rotate: 10, scale: 1.35 },
  chime: { rotate: -50 },
  comet: { rotate: -22, x: 24, y: -24 },
  confetti: { rotateY: 90 },
  ink: { scale: 1.65 },
  lock: { rotateY: 90, y: -9 },
  orbit: { rotate: 155, x: 12 },
  pulse: { rotateX: 65, scale: 1.4 },
  spark: { rotate: -65, scale: 0.95 },
  stamp: { rotate: 22, scale: 1.9 },
} as const;
const home = {
  opacity: 1,
  rotate: 0,
  rotateX: 0,
  rotateY: 0,
  scale: 1,
  x: 0,
  y: 0,
};
const rays = Array.from({ length: 12 }, (_, i) => i * 30);
function Accent({ effect, rate }: { effect: Effect; rate: number }) {
  const transition = { duration: DURATION.complex / rate, ease: EASE_OUT };
  if (effect === "pulse" || effect === "ink" || effect === "stamp") {
    return (
      <motion.span
        className={cn(
          "absolute inset-0 rounded-full border-2 border-current",
          effect === "ink" && "bg-current",
          effect === "stamp" && "rounded-md border-dashed",
        )}
        initial={{ opacity: 0.45, scale: 0.96 }}
        animate={{ opacity: 0, scale: effect === "pulse" ? 2.6 : 1.8 }}
        transition={transition}
      />
    );
  }
  if (effect === "chime" || effect === "lock") {
    return [-1, 1].map((side) => (
      <motion.span
        className="absolute h-1/2 w-1/3 rounded-full border-current"
        style={{
          borderLeftWidth: side < 0 ? 2 : 0,
          borderRightWidth: side > 0 ? 2 : 0,
        }}
        key={side}
        initial={{ opacity: 0, x: side * 9 }}
        animate={{
          opacity: [0, 1, 0],
          x: side * 25,
          y: effect === "chime" ? -6 : 0,
        }}
        transition={transition}
      />
    ));
  }
  return rays.map((angle) => {
    const radians = (angle * Math.PI) / 180;
    const distance = angle % 60 === 0 ? 37 : 27;
    const confetti = effect === "confetti";
    const comet = effect === "comet";
    const travel = effect === "orbit" ? radians + 1 : radians;
    const dx = Math.cos(travel) * distance;
    const dy = Math.sin(travel) * distance;
    return (
      <motion.span
        key={angle}
        className={cn(
          "absolute size-1 rounded-full bg-current",
          effect === "spark" && "h-0.5 w-2",
          confetti && "h-2 rounded-sm",
          confetti && angle % 90 === 0 && "bg-warning",
          confetti && angle % 90 === 30 && "bg-info",
        )}
        initial={{
          opacity: 0,
          rotate: angle,
          x: Math.cos(radians) * 8,
          y: Math.sin(radians) * 8,
        }}
        animate={{
          opacity: [0, 1, 0],
          rotate: angle + (confetti ? 240 : 0),
          x: comet ? -25 + dx * 0.5 : dx,
          y: comet ? 22 + dy * 0.5 : dy,
        }}
        transition={transition}
      />
    );
  });
}
export function SymbolTransition({
  active,
  first,
  second,
  effect = "burst",
  className,
  playbackRate,
  ...props
}: SymbolTransitionProps) {
  const { timing, reduced, rate } = sceneTiming(
    useReducedMotion(),
    playbackRate,
  );
  const previous = useRef(active);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setPlaying(active && !previous.current);
    previous.current = active;
  }, [active]);
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative inline-grid size-7 place-items-center",
        className,
      )}
    >
      {playing && active && !reduced && (
        <motion.span
          key="accent"
          className="absolute inset-0 grid place-items-center"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{ duration: DURATION.complex / rate, ease: EASE_OUT }}
          onAnimationComplete={() => setPlaying(false)}
        >
          <Accent effect={effect} rate={rate} />
        </motion.span>
      )}
      {[false, true].map((after) => {
        const visible = after === active;
        return (
          <motion.span
            key={after ? "after" : "before"}
            className="absolute inset-0 grid place-items-center"
            inert={!visible}
            initial={false}
            animate={visible ? home : { ...home, ...poses[effect], opacity: 0 }}
            transition={timing(visible ? 0.35 : 0)}
          >
            {[first, second][Number(after)]}
          </motion.span>
        );
      })}
    </span>
  );
}
