"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ComponentPropsWithRef, useEffect, useState } from "react";
import { DURATION, EASE_IN_OUT } from "../../lib/animation";

const panels = [-1.5, -0.5, 0.5, 1.5];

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
  const angle = useMotionValue(active ? 9 : 73);
  useEffect(() => {
    const target = active ? 9 : 73;
    if (reduced) {
      angle.set(target);
      return;
    }
    const playback = animate(angle, target, {
      duration: DURATION.complex,
      ease: EASE_IN_OUT,
    });
    return () => playback.stop();
  }, [active, angle, reduced]);
  const projection = useTransform(angle, (a) => Math.cos((a * Math.PI) / 180));
  const shade = useTransform(angle, [0, 75], [0, 0.34]);
  return (
    <button
      {...props}
      type={type}
      aria-pressed={active}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) {
          return;
        }
        setLocal(!active);
        onPressedChange?.(!active);
      }}
      className={cn(
        "focus-ring relative shrink-0 cursor-pointer select-none outline-none disabled:cursor-not-allowed disabled:opacity-50",
        "aspect-[1.54] w-96 max-w-full",
        className
      )}
    >
      <span className="perspective-[850px] absolute inset-0">
        <motion.span
          className="absolute inset-x-0 bottom-0 h-4 rounded-full bg-foreground/30 blur-md"
          style={{ scaleX: projection }}
        />
        <span className="transform-3d absolute inset-0">
          {panels.map((side, i) => (
            <Leaf
              key={side}
              side={side}
              index={i}
              angle={angle}
              src={src}
              shade={shade}
            />
          ))}
        </span>
      </span>
    </button>
  );
}

// All panel centres lie on the same depth plane. Project the centre spacing
// from the hinge angle so neighbouring edges coincide even during reversals.
function Leaf({
  side,
  index,
  angle,
  src,
  shade,
}: {
  side: number;
  index: number;
  angle: import("motion/react").MotionValue<number>;
  src: string;
  shade: import("motion/react").MotionValue<number>;
}) {
  const fold = useTransform(
    angle,
    (a) =>
      `translateX(${100 * side * Math.cos((a * Math.PI) / 180)}%) rotateY(${index % 2 ? a : -a}deg)`
  );
  return (
    <motion.span
      className="absolute top-0 left-[37.5%] h-full w-1/4"
      style={{ transform: fold }}
    >
      <span className="absolute -inset-x-px inset-y-0 overflow-hidden">
        <img
          alt=""
          draggable={false}
          src={src}
          className="absolute top-0 h-full w-[400%] max-w-none object-cover"
          style={{ left: `${-100 * index}%` }}
        />
        <motion.span
          style={{ opacity: shade }}
          className={cn(
            "absolute inset-0 bg-linear-to-r",
            index % 2
              ? "from-smooth-1000 to-smooth-1000/30"
              : "from-transparent to-on-brand/70"
          )}
        />
      </span>
    </motion.span>
  );
}
