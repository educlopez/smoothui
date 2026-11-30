"use client";

import RansomNote from "@repo/smoothui/components/ransom-note";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export default function RansomNoteDemo() {
  const [seed, setSeed] = useState(1);
  const [runId, setRunId] = useState(0);

  return (
    <div className="grid min-h-56 w-full place-items-center text-center">
      <RansomNote
        animate="assemble"
        className="text-3xl"
        key={`${seed}-${runId}`}
        seed={seed}
        stagger={0.04}
        text="CUT AND PASTE"
      />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setSeed((value) => value + 1)}>
          Shuffle letters
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setRunId((value) => value + 1)}>
          Replay
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
