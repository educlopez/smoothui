"use client";

import ClipCornersButton from "@repo/smoothui/components/clip-corners-button";
import { Frame } from "lucide-react";
import { useState } from "react";

export default function ClipCornersButtonDemo() {
  const [selected, setSelected] = useState(false);
  return (
    <ClipCornersButton
      aria-pressed={selected}
      onClick={() => setSelected((value) => !value)}
    >
      <Frame aria-hidden="true" size={16} />
      Select frame
    </ClipCornersButton>
  );
}
