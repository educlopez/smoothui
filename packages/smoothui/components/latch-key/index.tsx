"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

export type LatchKeyProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-pressed"
> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
};
export default function LatchKey({
  className,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  type = "button",
  children,
  ...props
}: LatchKeyProps) {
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
        "size-36 rounded-3xl bg-smooth-900 p-2 shadow-xl dark:bg-smooth-100",
        className,
      )}
    >
      <motion.span
        animate={{ rotateX: active ? 0 : 8, y: active ? 1 : -8 }}
        transition={transition}
        className="relative grid size-full place-items-center rounded-2xl border border-foreground/10 bg-linear-to-b from-card to-primary text-3xl text-foreground shadow-lg"
      >
        <span
          className={cn(
            "absolute top-5 h-1.5 w-9 rounded-full",
            active
              ? "bg-success shadow-[0_0_14px_var(--color-success)]"
              : "bg-foreground/20",
          )}
        />
        {children}
      </motion.span>
    </button>
  );
}
