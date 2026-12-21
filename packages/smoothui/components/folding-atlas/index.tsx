"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentPropsWithRef, useEffect, useState } from "react";
import { DURATION, EASE_IN_OUT } from "../../lib/animation";
import { atlasHinges } from "./hinges";

const leaves = ["west", "inner-west", "inner-east", "east"] as const;

export type FoldingAtlasProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-pressed" | "children"
> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  src: string;
};

export default function FoldingAtlas({
  className,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  type = "button",
  src,
  ...props
}: FoldingAtlasProps) {
  const reduced = useReducedMotion();
  const [local, setLocal] = useState(defaultPressed);
  const active = pressed ?? local;
  const position = useMotionValue(active ? 1 : 0);
  useEffect(() => {
    const target = Number(active);
    if (reduced) {
      position.set(target);
      return;
    }
    const playback = animate(position, target, {
      duration: DURATION.complex,
      ease: EASE_IN_OUT,
    });
    return () => playback.stop();
  }, [active, position, reduced]);

  const pose = useTransform(position, atlasHinges);
  const shadow = useTransform(pose, (panels) => (0.5 - panels[0].x) * 2);
  const pitch = useTransform(position, [0, 1], [16, 0]);
  // The flat print covers subpixel raster seams once the rigid leaves align.
  const flat = useTransform(position, [0.98, 1], [0, 1]);

  return (
    <button
      {...props}
      type={type}
      aria-pressed={active}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          setLocal(!active);
          onPressedChange?.(!active);
        }
      }}
      className={cn(
        "@container focus-ring relative aspect-[1.54] w-96 max-w-full shrink-0 cursor-pointer select-none outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="perspective-[900px] pointer-events-none absolute inset-0"
      >
        <motion.span
          className="absolute inset-x-1 bottom-0 h-3 rounded-full bg-foreground/30 blur-md"
          style={{ scaleX: shadow }}
        />
        <motion.span
          className="transform-3d absolute inset-0"
          style={{ rotateX: pitch }}
        >
          {leaves.map((leaf, index) => (
            <Leaf index={index} key={leaf} pose={pose} src={src} />
          ))}
          <motion.img
            alt=""
            className="absolute inset-0 size-full object-cover [transform:translateZ(0.1px)]"
            draggable={false}
            src={src}
            style={{ opacity: flat }}
          />
        </motion.span>
      </span>
    </button>
  );
}

function Leaf({
  index,
  pose,
  src,
}: {
  index: number;
  pose: MotionValue<ReturnType<typeof atlasHinges>>;
  src: string;
}) {
  const transform = useTransform(pose, (panels) => {
    const { degrees, x, z } = panels[index];
    return `translate3d(${400 * x}%,0,${100 * z}cqw) rotateY(${degrees}deg)`;
  });
  const shadow = useTransform(
    pose,
    (panels) =>
      (Math.abs(panels[index].degrees) / 76) * (index % 2 ? 0.41 : 0.13),
  );
  return (
    <motion.span
      className="absolute inset-y-0 left-0 w-1/4 origin-left"
      data-atlas-leaf={index}
      style={{ transform }}
    >
      <span className="absolute inset-0 overflow-hidden bg-card">
        <img
          alt=""
          className="absolute inset-y-0 h-full w-[400%] max-w-none object-cover"
          draggable={false}
          src={src}
          style={{ left: `${-100 * index}%` }}
        />
        <motion.span
          className="absolute inset-0 bg-linear-to-r from-smooth-1000/20 to-smooth-1000"
          style={{ opacity: shadow }}
        />
        {index > 0 && (
          <motion.span
            className="absolute inset-y-0 left-0 w-px bg-foreground"
            style={{ opacity: shadow }}
          />
        )}
      </span>
    </motion.span>
  );
}
