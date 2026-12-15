"use client";

import VideoAmbient from "@repo/smoothui/components/video-ambient";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;

// Nicola Narracci / Pexels. See the component page for the footage credit.
const CLIP =
  "https://videos.pexels.com/video-files/35567433/15070529_1920_1080_30fps.mp4";

export default function VideoAmbientDemo() {
  const [glow, setGlow] = useState(true);
  const [intensity, setIntensity] = useState(0.82);

  return (
    <div className="relative grid h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 min-h-72 w-full place-items-center overflow-hidden bg-smooth-1000 px-7 dark:bg-smooth-50">
      <VideoAmbient
        alt="A field of colour waves flowing and changing hue"
        blur={39}
        className="aspect-video w-full max-w-[26rem]"
        controls
        gain={1.12}
        glow={glow}
        intensity={intensity}
        loop
        muted
        rounded={12}
        saturation={1.85}
        scale={1.35}
        src={CLIP}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          disabled={!glow}
          label="Intensity"
          max={1}
          min={0}
          onChange={(event) => setIntensity(event.currentTarget.valueAsNumber)}
          step={0.05}
          value={intensity}
        />
        <DemoOptionButton onClick={() => setGlow((previous) => !previous)}>
          {glow ? "Disable glow" : "Enable glow"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
