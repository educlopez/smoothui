"use client";
import GlyphBloom from "@repo/smoothui/components/glyph-bloom";
import { useState } from "react";
import { GALLERY_ART as art } from "./shared/gallery-art";

export const fullCanvas = true;
export default function GlyphBloomDemo() {
  const [printed, setPrinted] = useState(false);
  return (
    <GlyphBloom
      {...art.dawn}
      className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
      printed={printed}
    >
      <button
        type="button"
        aria-label="Glyph print"
        aria-pressed={printed}
        onClick={() => setPrinted(!printed)}
        className="focus-ring absolute inset-0 grid place-items-center outline-none focus-visible:ring-inset"
      >
        <span
          aria-hidden="true"
          className="absolute bottom-6 rounded-full bg-card px-5 py-3 font-medium text-foreground text-sm shadow-sm"
        >
          {printed ? "Original" : "Print"}
        </span>
      </button>
    </GlyphBloom>
  );
}
