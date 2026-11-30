"use client";

import LiquidMetal from "@repo/smoothui/components/liquid-metal";
import { useState } from "react";

export default function LiquidMetalDemo() {
  const [gold, setGold] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 px-4">
      <LiquidMetal
        className="h-48 w-full rounded-2xl"
        distortion={1.15}
        pointerInfluence
        speed={0.9}
        variant={gold ? "gold" : "chrome"}
      />
      <button
        aria-pressed={gold}
        className="focus-ring rounded-full bg-card px-3 py-2 text-sm outline-none hover:bg-secondary"
        onClick={() => setGold((value) => !value)}
        type="button"
      >
        Gold finish
      </button>
    </div>
  );
}
