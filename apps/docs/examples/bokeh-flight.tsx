"use client";
import BokehFlight from "@repo/smoothui/components/bokeh-flight";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";
export const fullCanvas = true;
const images = Object.values(GALLERY_ART).map((photo) => photo.src);
export default function BokehFlightDemo() {
  const [paused, set] = useState(false),
    [focus, plane] = useState(1);
  return (
    <div className="relative w-full">
      <BokehFlight
        className="@container in-[#poster-root]:mx-auto grid in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl place-items-center"
        images={images}
        focus={focus}
        paused={paused}
      >
        <div className="pointer-events-none text-center text-foreground">
          <div className="font-semibold text-[clamp(1.6rem,6.4cqi,5rem)] leading-[.94] tracking-tighter">
            Out of
            <br />
            office.
          </div>
          <a
            href="/docs/components?category=Image+%26+Gallery"
            className="focus-ring pointer-events-auto mt-4 inline-flex h-10 items-center rounded-full bg-foreground px-4 font-medium text-background text-sm outline-none"
          >
            View gallery
          </a>
        </div>
      </BokehFlight>
      <DemoOptionsPanel>
        <DemoOptionRange
          min={0.25}
          max={1.75}
          step={0.01}
          label="Focus"
          value={focus}
          onChange={(e) => plane(e.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => set(!paused)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
