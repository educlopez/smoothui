"use client";

import BreakpointIndicator from "@repo/smoothui/components/breakpoint-indicator";

export const fullCanvas = true;

export default function BreakpointIndicatorDemo() {
  return (
    <div className="relative grid h-[var(--demo-stage-height,100dvh)] w-full place-items-center">
      <BreakpointIndicator className="static" enabled fixed={false} showRuler />
    </div>
  );
}
