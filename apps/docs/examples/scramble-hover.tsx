"use client";

import ScrambleHover from "@repo/smoothui/components/scramble-hover";

export default function ScrambleHoverDemo() {
  return (
    <div className="font-medium text-4xl tracking-tight">
      <ScrambleHover duration={800} speed={50}>
        SmoothUI
      </ScrambleHover>
    </div>
  );
}
