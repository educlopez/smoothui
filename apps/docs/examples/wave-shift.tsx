"use client";
import WaveShift from "@repo/smoothui/components/wave-shift";
import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

const modes = ["up", "right", "center"] as const;
export default function WaveShiftDemo() {
  const [mode, setMode] = useState<(typeof modes)[number]>("up");
  const [on, setOn] = useState(false);
  const toggle = () => setOn((value) => !value);
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <button
        aria-label="Night mode"
        aria-pressed={on}
        type="button"
        className="focus-ring rounded-3xl outline-none"
        onClick={toggle}
      >
        <WaveShift scene={Number(on)} direction={mode} className="rounded-3xl">
          <div
            className={
              on
                ? "grid h-36 w-60 place-items-center bg-foreground text-background"
                : "grid h-36 w-60 place-items-center bg-primary text-primary-foreground"
            }
          >
            {on ? (
              <Moon aria-label="Night" size={52} />
            ) : (
              <Sun aria-label="Day" size={52} />
            )}
          </div>
        </WaveShift>
      </button>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Direction"
          options={modes.map((value) => ({ label: value, value }))}
          value={mode}
          onChange={(event) => {
            const next = modes.find((value) => value === event.target.value);
            if (next) {
              setMode(next);
            }
          }}
        />
      </DemoOptionsPanel>
    </div>
  );
}
