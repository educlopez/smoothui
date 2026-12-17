"use client";
import PrismBeam from "@repo/smoothui/components/prism-beam";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

const modes = ["forward", "reverse"] as const;
export default function PrismBeamDemo() {
  const [mode, setMode] = useState<(typeof modes)[number]>("forward");
  const [on, setOn] = useState(false);
  const toggle = () => setOn((value) => !value);
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <PrismBeam
        active={!on}
        reverse={mode === "reverse"}
        className="rounded-full bg-card p-0.5"
      >
        <button
          type="button"
          className="focus-ring flex h-12 items-center gap-2 rounded-full px-6 font-medium outline-none"
          onClick={toggle}
        >
          <Sparkles aria-hidden="true" size={18} />
          {on ? "Connected" : "Connect"}
        </button>
      </PrismBeam>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Direction"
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
