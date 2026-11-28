"use client";

import BreakpointIndicator from "@repo/smoothui/components/breakpoint-indicator";

export default function BreakpointIndicatorDemo() {
  return (
    <div className="relative mx-auto h-64 w-full max-w-2xl overflow-hidden rounded-xl border border-foreground/10 bg-foreground/[0.02] px-4 py-8">
      <BreakpointIndicator enabled fixed={false} showRuler />
    </div>
  );
}
