"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { type BloodTint, useBloodStage } from "../../lib/blood-stage";

export type BloodTypeProps = ComponentPropsWithRef<"div"> & {
  /** How many runs leave the lettering, from 0.3 to 2. */
  amount?: number;
  /** Freeze the runs where they are. */
  paused?: boolean;
  /** Change this key to bleed again without remounting the content. */
  replay?: number | string;
  /** Red, green and blue from zero to one. Keep the reference stable. */
  tint?: BloodTint;
};

export default function BloodType({
  children,
  className,
  amount = 1,
  paused,
  replay,
  tint,
  ...props
}: BloodTypeProps) {
  const { output, source } = useBloodStage({
    amount: Math.min(2, Math.max(0.3, amount)),
    mode: "type",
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
