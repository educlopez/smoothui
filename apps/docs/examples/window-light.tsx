"use client";
import WindowLight from "@repo/smoothui/components/window-light";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;
export default function WindowLightDemo() {
  const [angle, setAngle] = useState(63);
  const [open, setOpen] = useState(74);
  const [foliage, setFoliage] = useState(true);
  return (
    <div className="relative w-full">
      <WindowLight
        angle={angle}
        foliage={foliage}
        openness={open / 100}
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl rounded-none"
      />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setFoliage(!foliage)}>
          {foliage ? "Hide palm" : "Show palm"}
        </DemoOptionButton>
        <DemoOptionRange
          label="Angle"
          min={0}
          max={180}
          value={angle}
          unit="°"
          onChange={(event) => setAngle(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionRange
          label="Opening"
          min={0}
          max={100}
          value={open}
          unit="%"
          onChange={(event) => setOpen(event.currentTarget.valueAsNumber)}
        />
      </DemoOptionsPanel>
    </div>
  );
}
