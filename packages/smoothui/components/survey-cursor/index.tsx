"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { usePointerPlane } from "../../lib/pointer-plane";

export type SurveyCursorProps = ComponentPropsWithRef<"div"> & {
  /** Display a centred resting pose. */
  resting?: boolean;
};
export default function SurveyCursor({
  children,
  className,
  resting = false,
  ...props
}: SurveyCursorProps) {
  const { x, y, opacity, plane, coords } = usePointerPlane(
    resting,
    useReducedMotion(),
  );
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
        <motion.div style={{ x, y }} className="absolute top-1/2 left-1/2">
          <div className="absolute -left-[100vw] h-px w-[200vw] bg-on-brand/80" />
          <div className="absolute -top-[100vh] h-[200vh] w-px bg-on-brand/80" />
          <div className="-translate-1/2 absolute size-7 rounded-full border border-on-brand" />
          <motion.span className="absolute translate-x-3 translate-y-3 whitespace-nowrap rounded-md bg-card px-2 py-1 font-mono text-foreground text-xs shadow-sm">
            {coords}
          </motion.span>
        </motion.div>
      </motion.div>
    </div>
  );
}
