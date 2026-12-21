"use client";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useId } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";
export type LiquidClusterProps = ComponentPropsWithRef<"div"> & {
  expanded: boolean;
  layout?: "fan" | "row";
};
export default function LiquidCluster({
  expanded,
  layout = "row",
  className,
  ...props
}: LiquidClusterProps) {
  const reduced = useReducedMotion();
  const id = useId();
  return (
    <div
      {...props}
      aria-hidden="true"
      className={cn(
        "relative grid h-28 w-52 place-items-center text-brand",
        className,
      )}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10"
            />
          </filter>
        </defs>
      </svg>
      <div
        className="absolute inset-0 grid place-items-center"
        style={{ filter: `url(#${id})` }}
      >
        {[-2, -1, 0, 1, 2].map((n) => (
          <motion.span
            key={n}
            className="absolute size-10 rounded-full bg-current"
            initial={false}
            animate={{
              scale: expanded ? 1 : 1.45,
              x: expanded ? n * 40 : 0,
              y: expanded && layout === "fan" ? n * n * 11 - 22 : 0,
            }}
            transition={
              reduced
                ? DURATION_INSTANT
                : { ...SPRING_DEFAULT, delay: Math.abs(n) * 0.03 }
            }
          />
        ))}
      </div>
    </div>
  );
}
