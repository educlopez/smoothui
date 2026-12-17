"use client";
import AlloySurface from "@repo/smoothui/components/alloy-surface";
import { AudioLines } from "lucide-react";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

const modes = ["silver", "rose", "titanium"] as const;
export default function AlloySurfaceDemo() {
  const [mode, setMode] = useState<(typeof modes)[number]>("silver");
  const [on, setOn] = useState(false);
  const toggle = () => setOn((value) => !value);
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <AlloySurface finish={mode} className="rounded-full p-3 shadow-sm">
        <button
          type="button"
          className="focus-ring flex h-14 items-center gap-2 rounded-full bg-foreground px-6 font-semibold text-background outline-none"
          onClick={toggle}
        >
          <AudioLines aria-hidden="true" />
          {on ? "Mute" : "Studio audio"}
        </button>
      </AlloySurface>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Finish"
          options={modes.map((value) => ({ label: value, value }))}
          value={mode}
          onValueChange={(selectedValue) => {
            const next = modes.find((value) => value === selectedValue);
            if (next) {
              setMode(next);
            }
          }}
        />
      </DemoOptionsPanel>
    </div>
  );
}
