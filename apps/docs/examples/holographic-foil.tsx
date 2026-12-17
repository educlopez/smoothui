"use client";

import HolographicFoil, {
  HOLO_PRESETS,
  type HolographicFoilPreset,
} from "@repo/smoothui/components/holographic-foil";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { holographicFoilCard } from "./shared/holographic-foil-card";

const RANGES = [
  ["Intensity", "intensity", 0, 1, 0.01],
  ["Pattern scale", "scale", 0.35, 3, 0.05],
  ["Edge sparkle", "edgeSparkle", 0, 1, 0.01],
  ["Frame", "frame", 0, 12, 0.25, "%"],
  ["Glare", "glare", 0, 1, 0.01],
  ["Tilt", "tiltMax", 0, 25, 1, "°"],
  ["Hover lift", "hoverScale", 1, 1.15, 0.01],
  ["Radius", "radius", 0, 28, 1, "px"],
  ["Width", "width", 140, 320, 4, "px"],
  ["Idle speed", "sheenSpeed", 0.2, 2, 0.05],
] as const;

const STOCK = [
  { label: "Silver", value: "#e2e6ec" },
  { label: "Rose", value: "#f3a5cf" },
  { label: "Champagne", value: "#f3cf92" },
];

const DEFAULTS = {
  edgeSparkle: 0.8,
  frame: 3.75,
  glare: 0.5,
  hoverScale: 1.04,
  intensity: 0.85,
  radius: 14,
  scale: 1,
  sheenSpeed: 1,
  tiltMax: 14,
  width: 240,
};

export default function HolographicFoilDemo() {
  const [values, setValues] = useState(DEFAULTS);
  const [preset, setPreset] = useState<HolographicFoilPreset>("bursts");
  const [idle, setIdle] = useState(true);
  const [shadow, setShadow] = useState(true);
  const [reverse, setReverse] = useState(true);
  const [foilColor, setFoilColor] = useState(STOCK[0].value);

  return (
    <div className="grid w-full place-items-center px-6 py-5">
      <HolographicFoil
        {...values}
        alt={holographicFoilCard.alt}
        backImage={
          reverse ? "/examples/holographic-foil/reverse.webp" : undefined
        }
        foilColor={foilColor}
        idle={idle}
        image={holographicFoilCard.src}
        preset={preset}
        shadow={shadow}
      />
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Preset"
          value={preset}
          options={HOLO_PRESETS.map((value) => ({
            label: value[0].toUpperCase() + value.slice(1),
            value,
          }))}
          onValueChange={(selectedValue) => {
            const next = HOLO_PRESETS.find((value) => value === selectedValue);
            if (next) {
              setPreset(next);
            }
          }}
        />
        <DemoOptionSelect
          label="Foil color"
          value={foilColor}
          options={STOCK}
          onValueChange={(selectedValue) => setFoilColor(selectedValue)}
        />
        {RANGES.map(([label, name, min, max, step, unit]) => (
          <DemoOptionRange
            key={name}
            label={label}
            min={min}
            max={max}
            step={step}
            unit={unit}
            value={values[name]}
            onChange={(event) => {
              const value = event.currentTarget.valueAsNumber;
              setValues((previous) => ({ ...previous, [name]: value }));
            }}
          />
        ))}
        <DemoOptionButton onClick={() => setIdle(!idle)} aria-pressed={idle}>
          Idle motion
        </DemoOptionButton>
        <DemoOptionButton
          onClick={() => setShadow(!shadow)}
          aria-pressed={shadow}
        >
          Shadow
        </DemoOptionButton>
        <DemoOptionButton
          onClick={() => setReverse(!reverse)}
          aria-pressed={reverse}
        >
          Back face
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
