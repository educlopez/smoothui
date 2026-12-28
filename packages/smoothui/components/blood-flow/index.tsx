"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { type BloodTint, useBloodStage } from "../../lib/blood-stage";

export type BloodFlowProps = ComponentPropsWithRef<"div"> & {
  /** How much blood pours, from 0.3 to 2. */
  amount?: number;
  /** Freeze the flow where it is. */
  paused?: boolean;
  /** Change this key to pour again without remounting the content. */
  replay?: number | string;
  /** Red, green and blue from zero to one. Keep the reference stable. */
  tint?: BloodTint;
};

export default function BloodFlow({
  children,
  className,
  amount = 1,
  paused,
  replay,
  tint,
  ...props
}: BloodFlowProps) {
  const { output, source } = useBloodStage({
    amount: Math.min(2, Math.max(0.3, amount)),
    mode: "flow",
    paused,
    replay,
    tint,
  });
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden", className)}
    >
      <div ref={source} className="relative h-full w-full">
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      >
        <canvas ref={output} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}
