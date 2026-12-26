"use client";
import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useRef, useState } from "react";
import { useOutsidePress } from "../../hooks/use-outside-press";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type MarkerSwipeProps = ComponentPropsWithRef<"mark"> & {
  active?: boolean;
  preview?: string;
  alt?: string;
};
export default function MarkerSwipe({
  active,
  children,
  className,
  preview,
  alt = "",
  ...props
}: MarkerSwipeProps) {
  const reduced = useReducedMotion(),
    [hover, set] = useState(false),
    [pin, show] = useState(false);
  const visible = active ?? (hover || pin);
  const trigger = useRef<HTMLButtonElement>(null);
  useOutsidePress(trigger, pin, () => show(false));
  const transition = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  return (
    <mark
      {...props}
      className={cn(
        "relative isolate inline-block bg-transparent text-inherit",
        visible && "z-10",
        className,
      )}
    >
      <motion.span
        aria-hidden="true"
        className="absolute -inset-x-0.5 inset-y-0 -z-10 -rotate-1 bg-success/35"
        initial={false}
        animate={{ scaleY: visible ? 1.12 : 1 }}
        transition={transition}
      />
      {preview ? (
        <button
          ref={trigger}
          type="button"
          className="focus-ring relative cursor-pointer rounded-sm text-inherit outline-none pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-(--sui-control) pointer-coarse:after:-translate-y-1/2"
          aria-expanded={visible}
          onPointerEnter={() => {
            if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
              set(true);
            }
          }}
          onPointerLeave={() => set(false)}
          onClick={() => show(!pin)}
          onBlur={() => {
            show(false);
            set(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              set(false);
              show(false);
            }
          }}
        >
          {children}
        </button>
      ) : (
        children
      )}
      <AnimatePresence>
        {preview && visible ? (
          <motion.span
            className="pointer-events-none absolute top-full left-1/2 mt-2 aspect-[1.35] w-[min(48vw,15rem)] origin-top -translate-x-1/2 overflow-hidden rounded-2xl border-[5px] border-card bg-card shadow-xl"
            initial={reduced ? false : { opacity: 0, scale: 0.95, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={transition}
          >
            <svg role="img" aria-label={alt || "Preview"} className="size-full">
              <image
                href={preview}
                width="100%"
                height="100%"
                preserveAspectRatio="xMidYMid slice"
              />
            </svg>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </mark>
  );
}
