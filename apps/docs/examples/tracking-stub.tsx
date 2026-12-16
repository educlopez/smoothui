"use client";

import TrackingStub from "@repo/smoothui/components/tracking-stub";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;

export default function TrackingStubDemo() {
  const [reset, setReset] = useState(0);
  return (
    <div className="relative grid h-[var(--demo-stage-height,29rem)] min-h-72 place-items-center px-6 py-6">
      <TrackingStub className="max-w-[30rem]" key={reset} />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setReset((step) => step + 1)}>
          Reset label
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
