"use client";

import SoftBlurIn from "@repo/smoothui/components/soft-blur-in";

export default function SoftBlurInDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center px-4 text-center">
      <SoftBlurIn className="font-allo-display font-semibold text-5xl tracking-tight">
        Out of focus.
      </SoftBlurIn>
    </div>
  );
}
