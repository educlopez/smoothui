"use client";
import DynamicIsland, {
  IslandTimerRuler,
} from "@repo/smoothui/components/dynamic-island";
import { useState } from "react";

export default function IslandRulerDemo() {
  const [show, setShow] = useState(false);
  return (
    <div className="flex min-h-64 w-full flex-col items-center justify-center gap-8">
      <DynamicIsland
        showControls={false}
        timerContent={<IslandTimerRuler />}
        view={show ? "timer" : "idle"}
      />
      <button
        className="focus-ring state-transition min-h-10 rounded-full border border-input bg-card px-3 text-xs outline-none hover:bg-muted"
        onClick={() => setShow((value) => !value)}
        type="button"
      >
        {show ? "Close ruler" : "Open timer ruler"}
      </button>
    </div>
  );
}
