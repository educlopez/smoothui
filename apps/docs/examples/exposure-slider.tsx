"use client";

import ExposureSlider from "@repo/smoothui/components/exposure-slider";
import Image from "next/image";
import { useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

export default function ExposureSliderDemo() {
  const [exposure, setExposure] = useState(0);
  return (
    <div className="grid w-full max-w-md justify-items-center gap-4">
      <div className="relative aspect-[2/1] w-full overflow-hidden rounded-2xl bg-muted">
        <Image
          {...GALLERY_ART.sunlitGrove}
          className="object-cover"
          fill
          loading="eager"
          sizes="(max-width: 640px) 90vw, 448px"
          style={{ filter: `brightness(${2 ** exposure})` }}
        />
      </div>
      <ExposureSlider
        label="Photo exposure"
        max={1.5}
        min={-1.5}
        onChange={setExposure}
        step={0.1}
      />
    </div>
  );
}
