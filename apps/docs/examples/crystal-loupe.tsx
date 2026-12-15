"use client";
import CrystalLoupe from "@repo/smoothui/components/crystal-loupe";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

export const fullCanvas = true;

export default function CrystalLoupeDemo() {
  const [radius, setRadius] = useState(0.18);
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative w-full">
      <CrystalLoupe
        radius={radius}
        className="h-[var(--demo-stage-height,24rem)] min-h-[22rem] w-full"
        {...GALLERY_ART.alpine}
        imageClassName="inset-auto top-[34%] left-[20%] h-[45%] w-[60%]"
        sourceClassName="bg-card text-foreground"
        markFallback
        paused={paused}
        artwork={
          <div className="absolute inset-0 px-[20%]">
            <div className="absolute inset-x-[20%] top-[12%] space-y-1">
              <p
                className="text-muted-foreground text-xs uppercase tracking-widest"
                data-loupe-layer=""
              >
                Issue 01 · Field notes
              </p>
              <p
                className="whitespace-nowrap font-serif text-lg leading-tight sm:text-3xl"
                data-loupe-layer=""
              >
                At the snow line
              </p>
              <p
                className="whitespace-nowrap text-muted-foreground text-xs"
                data-loupe-layer=""
              >
                The first light moves across the ridge.
              </p>
            </div>
            <div className="absolute inset-x-[20%] top-[83%] space-y-1">
              <p className="font-medium text-sm" data-loupe-layer="">
                Light and elevation
              </p>
              <p
                className="whitespace-nowrap text-muted-foreground text-xs"
                data-loupe-layer=""
              >
                A study of the changing alpine landscape.
              </p>
            </div>
          </div>
        }
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Radius"
          min={0.09}
          max={0.35}
          step={0.01}
          value={radius}
          onChange={(event) => setRadius(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => setPaused(!paused)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
