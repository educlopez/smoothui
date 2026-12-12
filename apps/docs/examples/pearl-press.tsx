"use client";
import PearlPress from "@repo/smoothui/components/pearl-press";
import { useState } from "react";
export default function PearlPressDemo() {
  const [active, set] = useState(false);
  return (
    <PearlPress aria-pressed={active} onClick={() => set(!active)}>
      {active ? "Following" : "Follow"}
    </PearlPress>
  );
}
