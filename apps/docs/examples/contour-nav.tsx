"use client";

export const fullCanvas = true;

import ContourNav from "@repo/smoothui/components/contour-nav";

const items = [
  "Text",
  "Background",
  "Border",
  "Icon",
  "Usage",
  "Guidelines",
  "Contrast",
  "Tokens",
].map((label) => ({ label, value: label.toLowerCase() }));
export default function ContourNavDemo() {
  return (
    <div className="grid min-h-[var(--demo-stage-height,18rem)] w-full place-items-center p-4">
      <ContourNav
        className="w-40 in-[#poster-root]:[&_li>button]:min-h-8"
        defaultCurrent="text"
        items={items}
      />
    </div>
  );
}
