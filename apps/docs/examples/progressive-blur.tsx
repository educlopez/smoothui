"use client";

import ProgressiveBlur from "@repo/smoothui/components/progressive-blur";
import { useRef, useState } from "react";
import { DemoOptionRange, DemoOptionsPanel } from "./demo-options";

const UPDATES = [
  ["18 Jun", "Field notes", "Autumn collection"],
  ["17 Jun", "Material samples", "New finishes"],
  ["16 Jun", "Colour proofs", "Second edition"],
  ["15 Jun", "Print test", "Coastal series"],
  ["14 Jun", "Image selections", "Studio archive"],
  ["13 Jun", "First mock-up", "Field journal"],
  ["12 Jun", "Layout revision", "Summer catalog"],
  ["11 Jun", "Final export", "Coastal series"],
  ["10 Jun", "Cover options", "Volume four"],
  ["09 Jun", "Proofing pass", "Studio archive"],
];

export default function ProgressiveBlurDemo() {
  const scroll = useRef<HTMLElement>(null);
  const [extent, setExtent] = useState(24);
  return (
    <div className="grid min-h-80 w-full min-w-0 place-items-center px-6">
      <div className="relative h-64 w-full max-w-md overflow-hidden">
        <section
          aria-label="Studio archive"
          className="focus-ring h-full overflow-y-auto rounded-lg outline-none focus-visible:ring-inset"
          ref={scroll}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need direct access to the scroll region.
          tabIndex={0}
        >
          <ul className="divide-y divide-border px-2 py-2">
            {UPDATES.map(([time, title, series]) => (
              <li
                className="grid grid-cols-[auto_1fr] items-center gap-5 py-3"
                key={time}
              >
                <span className="text-muted-foreground text-xs tabular-nums">
                  {time}
                </span>
                <div>
                  <p className="font-medium text-sm">{title}</p>
                  <p className="text-muted-foreground text-xs">{series}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <ProgressiveBlur
          blur={17}
          direction="auto"
          extent={extent}
          scrollRef={scroll}
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Coverage"
          min={10}
          max={60}
          onChange={(e) => setExtent(e.currentTarget.valueAsNumber)}
          value={extent}
        />
      </DemoOptionsPanel>
    </div>
  );
}
