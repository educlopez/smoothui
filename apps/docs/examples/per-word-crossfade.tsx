"use client";

import PerWordCrossfade from "@repo/smoothui/components/per-word-crossfade";

export default function PerWordCrossfadeDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center px-4 text-center">
      <PerWordCrossfade className="font-allo-display font-semibold text-3xl tracking-tight sm:text-5xl">
        Good things take time.
      </PerWordCrossfade>
    </div>
  );
}
