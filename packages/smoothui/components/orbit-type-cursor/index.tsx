"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion, useTransform } from "motion/react";
import { type ComponentPropsWithRef, useId } from "react";
import { usePointerPlane } from "../../lib/pointer-plane";

export type OrbitTypeCursorProps = ComponentPropsWithRef<"div"> & {
  /** Display a centred resting pose. */
  resting?: boolean;
  label: string;
};
export default function OrbitTypeCursor({
  children,
  className,
  resting = false,
  label,
  ...props
}: OrbitTypeCursorProps) {
  const { x, y, opacity, plane } = usePointerPlane(resting, useReducedMotion());
  const id = useId();
  const turn = useTransform(x, (v) => v * 0.61);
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
        <motion.svg
          viewBox="0 0 120 120"
          className="absolute top-1/2 left-1/2 -m-16 size-32 fill-on-brand drop-shadow-md"
          style={{ rotate: turn, x, y }}
        >
          <defs>
            <path id={id} d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1 -92 0" />
          </defs>
          <text fontSize="11" fontWeight="600" letterSpacing="2">
            <textPath href={`#${id}`} textLength="285">
              {label}
            </textPath>
          </text>
          <circle cx="60" cy="60" r="4" />
        </motion.svg>
      </motion.div>
    </div>
  );
}
