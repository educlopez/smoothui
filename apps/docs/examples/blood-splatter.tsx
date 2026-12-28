"use client";
import BloodSplatter from "@repo/smoothui/components/blood-splatter";
import { useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";
import { BloodSource } from "./shared/blood-source";

export const fullCanvas = true;

export default function BloodSplatterDemo() {
  const [force, setForce] = useState(1);
  const [linger, setLinger] = useState(0);
  return (
    <>
      <BloodSplatter
        className="h-dvh in-[#poster-root]:h-[30rem] w-full cursor-crosshair select-none"
        force={force}
        linger={linger}
      >
        <div className="grid size-full place-items-center p-6">
          <BloodSource data-blood-edge="">
            <button
              aria-label="Splatter this button"
              className="focus-ring -my-2 min-h-10 cursor-pointer rounded-md px-3 text-foreground outline-none hover:bg-muted"
              type="button"
            >
              Splatter
            </button>
          </BloodSource>
        </div>
      </BloodSplatter>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Force"
          max={2}
          min={0.3}
          onChange={(event) => setForce(event.target.valueAsNumber)}
          step={0.1}
          value={force}
        />
        <DemoOptionRange
          label="Linger"
          max={20}
          min={0}
          onChange={(event) => setLinger(event.target.valueAsNumber)}
          step={1}
          unit="s"
          value={linger}
        />
      </DemoOptionsPanel>
    </>
  );
}
