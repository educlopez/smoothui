"use client";
import { cn } from "@repo/smoothui-utils";
import {
  motion,
  useReducedMotion,
  useTransform,
  useVelocity,
} from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { usePointerPlane } from "../../lib/pointer-plane";

export type LoupeCaptionProps = ComponentPropsWithRef<"div"> & {
  /** Display a centred resting pose. */
  resting?: boolean;
  label: string;
  preview: string;
};
export default function LoupeCaption({
  children,
  className,
  resting = false,
  label,
  preview,
  ...props
}: LoupeCaptionProps) {
  const { x, y, opacity, plane } = usePointerPlane(resting, useReducedMotion());
  const bank = useTransform(useVelocity(x), [-1700, 1700], [-13, 13]);
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      {children}
      <motion.div
        ref={plane}
        aria-hidden="true"
        style={{ opacity }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <motion.div
          className="absolute top-1/2 left-1/2 -mt-20 -ml-16 w-32 rounded-xl bg-card p-1.5 shadow-xl"
          style={{ rotate: bank, x, y }}
        >
          <img
            src={preview}
            alt=""
            className="aspect-square size-full rounded-lg object-cover"
          />
          <span className="block truncate px-1 pt-1.5 pb-1 text-center font-medium text-foreground text-xs">
            {label}
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
