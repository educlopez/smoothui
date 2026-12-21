"use client";
import AsciiWake, {
  type AsciiWakeProps,
} from "@repo/smoothui/components/ascii-wake";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;
export default function AsciiWakeDemo() {
  const [pattern, setPattern] = useState<AsciiWakeProps["pattern"]>("type");
  return (
    <div className="relative w-full">
      <AsciiWake
        className="bg-smooth-1000 text-smooth-50 dark:bg-smooth-50 dark:text-smooth-1000"
        pattern={pattern}
      >
        <div className="grid min-h-[var(--demo-stage-height,22rem)] place-items-center px-6 text-center">
          <p className="max-w-[13ch] font-semibold text-4xl leading-[1.03] tracking-tighter sm:text-6xl">
            Interfaces in motion.
          </p>
        </div>
      </AsciiWake>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Pattern"
          onValueChange={(selectedValue) =>
            setPattern(selectedValue as AsciiWakeProps["pattern"])
          }
          options={[
            { label: "Type", value: "type" },
            { label: "Grain", value: "grain" },
            { label: "Wire", value: "wire" },
          ]}
          value={pattern ?? "type"}
        />
      </DemoOptionsPanel>
    </div>
  );
}
