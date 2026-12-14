"use client";

import HoldRingButton from "@repo/smoothui/components/hold-ring-button";
import { Play, SkipForward } from "lucide-react";
import { useState } from "react";

export default function HoldRingButtonDemo() {
  const [message, setMessage] = useState("");
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <HoldRingButton
        countDown
        icon={<Play fill="currentColor" />}
        onHoldComplete={() => setMessage("Next episode selected")}
      >
        Next episode
      </HoldRingButton>
      <HoldRingButton
        icon={<SkipForward fill="currentColor" />}
        onHoldComplete={() => setMessage("Episode skipped")}
        tone="secondary"
      >
        Skip
      </HoldRingButton>
      <span className="sr-only" role="status">
        {message}
      </span>
    </div>
  );
}
