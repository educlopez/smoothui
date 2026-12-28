"use client";
import BloodProgress from "@repo/smoothui/components/blood-progress";
import { useEffect, useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;

export default function BloodProgressDemo() {
  const [value, setValue] = useState(0);
  const [taken, setTaken] = useState(false);
  useEffect(() => {
    if (taken || value >= 100) {
      return;
    }
    const timer = window.setTimeout(
      () => setValue((current) => Math.min(100, current + 14)),
      value === 0 ? 300 : 1100,
    );
    return () => window.clearTimeout(timer);
  }, [taken, value]);
  return (
    <>
      <div className="grid h-dvh in-[#poster-root]:h-[24rem] w-full place-items-center overflow-hidden px-8">
        <BloodProgress className="max-w-md" label="Compiling" value={value} />
      </div>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Value"
          max={100}
          min={0}
          onChange={(event) => {
            setTaken(true);
            setValue(event.target.valueAsNumber);
          }}
          unit="%"
          value={value}
        />
      </DemoOptionsPanel>
    </>
  );
}
