"use client";
import RefractedCompare from "@repo/smoothui/components/refracted-compare";
import { GripVertical } from "lucide-react";
import { useState } from "react";
import { GALLERY_ART as art } from "./shared/gallery-art";

export const fullCanvas = true;
export default function RefractedCompareDemo() {
  const [amount, setAmount] = useState(0.54);

  return (
    <div className="relative w-full">
      <RefractedCompare
        position={amount}
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
        first={art.coast.src}
        second={art.terracotta.src}
        description="Black sand coastline and terracotta dunes"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card text-foreground shadow-sm"
          style={{ left: `clamp(22px,${amount * 100}%,100% - 22px)` }}
        >
          <GripVertical size={18} />
        </span>
        <input
          aria-label="Reveal dunes"
          type="range"
          min={0}
          max={1}
          step={0.01}
          aria-valuetext={`${Math.round(amount * 100)}% dunes`}
          value={amount}
          onChange={(event) => setAmount(event.currentTarget.valueAsNumber)}
          className="focus-ring absolute inset-0 size-full cursor-ew-resize appearance-none bg-transparent outline-none focus-visible:ring-inset [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:size-px [&::-webkit-slider-thumb]:appearance-none"
        />
      </RefractedCompare>
    </div>
  );
}
