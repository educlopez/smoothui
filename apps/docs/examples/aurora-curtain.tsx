"use client";

import AuroraCurtain from "@repo/smoothui/components/aurora-curtain";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

const PALETTES = [
  {
    colors: ["var(--color-green)", "var(--color-blue)", "var(--color-brand)"],
    label: "Boreal",
    value: "boreal",
  },
  {
    colors: [
      "var(--color-amber)",
      "var(--color-destructive)",
      "var(--color-brand)",
    ],
    label: "Ember",
    value: "ember",
  },
] as const;

const DIRECTIONS = [
  { label: "Up", value: "up" },
  { label: "Down", value: "down" },
] as const;

export const fullCanvas = true;
export default function AuroraCurtainDemo() {
  const [paletteName, setPaletteName] = useState<string>(PALETTES[0].value);
  const [direction, setDirection] = useState<"up" | "down">("up");
  const [paused, setPaused] = useState(false);
  const [noise, setNoise] = useState(0.22);
  const palette =
    PALETTES.find(({ value }) => value === paletteName) ?? PALETTES[0];

  return (
    <div className="relative w-full">
      <AuroraCurtain
        bands={3}
        blur={0.46}
        noise={noise}
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl rounded-none bg-smooth-1000 dark:bg-smooth-50"
        colors={[...palette.colors]}
        direction={direction}
        paused={paused}
        speed={1.4}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Grain"
          value={noise}
          min={0}
          max={1}
          step={0.02}
          onChange={(event) => setNoise(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionSelect
          label="Palette"
          onValueChange={(selectedValue) => setPaletteName(selectedValue)}
          options={PALETTES}
          value={paletteName}
        />
        <DemoOptionSelect
          label="Direction"
          onValueChange={(selectedValue) =>
            setDirection(selectedValue === "down" ? "down" : "up")
          }
          options={DIRECTIONS}
          value={direction}
        />
        <DemoOptionButton onClick={() => setPaused((value) => !value)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
