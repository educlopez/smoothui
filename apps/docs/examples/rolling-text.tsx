"use client";

import RollingText from "@repo/smoothui/components/rolling-text";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export default function RollingTextDemo() {
  const [runId, setRunId] = useState(0);
  return (
    <div className="grid min-h-56 w-full place-items-center">
      <RollingText
        className="font-allo-display font-semibold text-5xl tracking-tight"
        key={runId}
        rampLength={6}
        text="Fieldwork"
      />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setRunId((id) => id + 1)}>
          Replay
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
