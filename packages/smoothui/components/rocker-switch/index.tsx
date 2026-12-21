"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

export type RockerSwitchProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-pressed" | "children"
> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
};
export default function RockerSwitch({
  className,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  type = "button",
  ...props
}: RockerSwitchProps) {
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
        "h-52 w-32 rounded-3xl bg-linear-to-b from-smooth-500 to-smooth-800 p-3 shadow-xl",
        className,
      )}
    >
      <span className="perspective-midrange grid size-full rounded-2xl bg-smooth-1000 p-1.5 dark:bg-smooth-50">
        <motion.span
          animate={{ rotateX: active ? 21 : -21, y: active ? 5 : -5 }}
          transition={transition}
          className={cn(
            "flex size-full flex-col items-center justify-between rounded-xl border border-on-brand/30 py-7 shadow-lg",
            active
              ? "bg-linear-to-b from-brand to-destructive"
              : "bg-linear-to-t from-smooth-600 to-smooth-800",
          )}
        >
          <span className="h-7 w-1.5 rounded-full bg-on-brand" />
          <span className="size-7 rounded-full border-4 border-on-brand" />
        </motion.span>
      </span>
    </button>
  );
}
