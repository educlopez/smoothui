"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

const slats = Array.from({ length: 10 }, (_, i) => i);
export type ShutterPrintProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-pressed" | "children"
> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  src: string;
  back: string;
};
export default function ShutterPrint({
  className,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  type = "button",
  src,
  back,
  ...props
}: ShutterPrintProps) {
  const reduced = useReducedMotion();
  const [local, setLocal] = useState(defaultPressed);
  const active = pressed ?? local;
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: DURATION.default, ease: EASE_IN_OUT };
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
        "focus-ring perspective-midrange relative isolate shrink-0 cursor-pointer select-none outline-none disabled:cursor-not-allowed disabled:opacity-50",
        "flex aspect-[4/3] w-72 max-w-full rounded-xl shadow-lg",
        className,
      )}
    >
      {slats.map((k) => (
        <motion.span
          key={k}
          className="transform-3d relative h-full flex-1"
          animate={{ rotateY: active ? 180 : 0 }}
          transition={{ ...transition, delay: reduced ? 0 : k * 0.012 }}
        >
          {[src, back].map((image, side) => (
            <span
              key={side === 0 ? "front" : "back"}
              className={cn(
                "backface-hidden absolute inset-0 overflow-hidden",
                side === 1 && "rotate-y-180",
              )}
            >
              <img
                alt=""
                src={image}
                className="absolute top-0 h-full w-[1000%] max-w-none object-cover"
                style={{ left: `${-100 * k}%` }}
              />
              <span className="absolute inset-0 bg-linear-to-r from-foreground/20 via-transparent to-transparent" />
            </span>
          ))}
        </motion.span>
      ))}
    </button>
  );
}
