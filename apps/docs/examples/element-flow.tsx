"use client";
import ElementFlow, {
  type Material,
} from "@repo/smoothui/components/element-flow";
import { useState } from "react";
import {
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

const materials = ["water", "fire", "earth", "air"] as const;
export default function ElementFlowDemo() {
  const [material, setMaterial] = useState<Material>("water");
  const [value, setValue] = useState(64);
  return (
    <div className="flex flex-col items-center gap-4">
      <div
        role="progressbar"
        aria-label="Storage used"
        aria-valuenow={value}
        className="relative flex h-44 w-72 max-w-full items-end overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-lg"
      >
        <ElementFlow material={material} value={value} />
        <span className="relative rounded-xl bg-card px-3 py-2 font-medium text-sm shadow-sm">
          {value} GB of 100 GB
        </span>
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Element"
          value={material}
          options={materials.map((item) => ({ label: item, value: item }))}
          onValueChange={(selectedValue) => {
            const next = materials.find((m) => m === selectedValue);
            if (next) {
              setMaterial(next);
            }
          }}
        />
        <DemoOptionRange
          label="Storage used"
          min={0}
          max={100}
          value={value}
          onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
        />
      </DemoOptionsPanel>
    </div>
  );
}
