"use client";
import PaperFan from "@repo/smoothui/components/paper-fan";
import { useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const photos = [
  GALLERY_ART.cove.src,
  GALLERY_ART.goldenMeadow.src,
  GALLERY_ART.autumnPath.src,
  GALLERY_ART.dawn.src,
  GALLERY_ART.goldenHeadland.src,
];
export default function PaperFanDemo() {
  const [value, setValue] = useState(114);
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <button
        type="button"
        className="focus-ring inline-grid max-w-full place-items-center rounded-xl outline-none"
        aria-label={value === 0 ? "Unfold prints" : "Fold prints"}
        onClick={() => setValue((current) => (current === 0 ? 114 : 0))}
      >
        <PaperFan images={photos} spread={value} />
      </button>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Spread"
          min={0}
          max={140}
          value={value}
          onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
        />
      </DemoOptionsPanel>
    </div>
  );
}
