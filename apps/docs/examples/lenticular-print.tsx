"use client";
import LenticularPrint from "@repo/smoothui/components/lenticular-print";
import { useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";
export default function LenticularPrintDemo() {
  const [value, setValue] = useState(38);
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <LenticularPrint
        label="Icebergs to sandstone"
        first={GALLERY_ART.roseIce.src}
        second={GALLERY_ART.sandstoneWindow.src}
        value={value}
        onValueChange={setValue}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Mix"
          min={0}
          max={100}
          value={value}
          onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
        />
      </DemoOptionsPanel>
    </div>
  );
}
