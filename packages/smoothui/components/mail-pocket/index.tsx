"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION, DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

export type MailPocketProps = Omit<
  ComponentPropsWithRef<"button">,
  "aria-pressed" | "children"
> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  src: string;
};
export default function MailPocket({
  className,
  pressed,
  defaultPressed = false,
  onPressedChange,
  onClick,
  type = "button",
  src,
  ...props
}: MailPocketProps) {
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
        "h-64 w-64",
        className,
      )}
    >
      <span className="absolute inset-x-0 bottom-2 h-40 rounded-xl bg-brand shadow-xl" />
      <motion.span
        className="absolute inset-x-4 bottom-6 h-40 rounded-lg bg-card p-2 shadow-md"
        animate={{ rotate: active ? -5 : 0, y: active ? -68 : 0 }}
        transition={transition}
      >
        <img alt="" src={src} className="size-full rounded-sm object-cover" />
      </motion.span>
      <span className="absolute inset-x-0 bottom-2 h-40 rounded-xl bg-linear-to-br from-brand via-brand-light to-brand [clip-path:polygon(0_0,50%_53%,100%_0,100%_100%,0_100%)]" />
      <span className="absolute inset-x-0 bottom-2 h-28 rounded-b-xl bg-linear-to-b from-on-brand/40 to-brand [clip-path:polygon(0_100%,50%_27%,100%_100%)]" />
    </button>
  );
}
