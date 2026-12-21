"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion, useTransform } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { usePointerPlane } from "../../lib/pointer-plane";

export type ProofCursorProps = ComponentPropsWithRef<"div"> & {
  /** Display a centred resting pose. */
  resting?: boolean;

  preview: string;
};
export default function ProofCursor({
  children,
  className,
  resting = false,
  preview,
  ...props
}: ProofCursorProps) {
  const { x, y, opacity, plane } = usePointerPlane(resting, useReducedMotion());
  const reverseX = useTransform(x, (v) => -v),
    reverseY = useTransform(y, (v) => -v);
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
        className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]"
      >
        <motion.div
          className="absolute top-1/2 left-1/2 -m-24 size-48 overflow-hidden rounded-sm border border-on-brand/70 shadow-xl"
          style={{ x, y }}
        >
          <motion.img
            alt=""
            src={preview}
            className="-translate-1/2 absolute top-1/2 left-1/2 h-[100cqh] w-[100cqw] max-w-none object-cover"
            style={{ x: reverseX, y: reverseY }}
          />
          {[
            "top-0 left-0 border-t-2 border-l-2",
            "top-0 right-0 border-t-2 border-r-2",
            "bottom-0 left-0 border-b-2 border-l-2",
            "right-0 bottom-0 border-r-2 border-b-2",
          ].map((pos) => (
            <span
              key={pos}
              className={cn("absolute size-5 border-on-brand", pos)}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
