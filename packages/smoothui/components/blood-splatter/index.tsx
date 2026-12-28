"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
import { type BloodTint, useBloodStage } from "../../lib/blood-stage";

export type BloodSplatterProps = ComponentPropsWithRef<"div"> & {
  /** Size and reach of each stain, from 0.3 to 2. */
  force?: number;
  /** Seconds before a stain dries up and leaves. Zero keeps it. */
  linger?: number;
  /** Stop new stains and freeze the running ones. */
  paused?: boolean;
  /** Red, green and blue from zero to one. Keep the reference stable. */
  tint?: BloodTint;
};

export default function BloodSplatter({
  children,
  className,
  force = 1,
  linger = 0,
  paused,
  tint,
  ...props
}: BloodSplatterProps) {
  const { output, source } = useBloodStage({
    amount: Math.min(2, Math.max(0.3, force)),
    linger: Math.max(0, linger),
    mode: "splatter",
    paused,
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
