"use client";

import DotCurrent from "@repo/smoothui/components/dot-current";

export default function DotCurrentDemo() {
  return (
    <DotCurrent
      className="grid h-(--demo-stage-height) min-h-64 w-full place-items-center"
      influence={156}
    >
      <div className="pointer-events-none relative grid justify-items-center gap-2 text-center">
        <p className="font-medium font-mono text-muted-foreground text-xs uppercase tracking-widest">
          SmoothUI
        </p>
        <p className="font-allo-display font-semibold text-3xl tracking-tight sm:text-5xl">
          Motion in the margins.
        </p>
      </div>
    </DotCurrent>
  );
}
