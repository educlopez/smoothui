"use client";

import SectorScan, { type Sector } from "@repo/smoothui/components/sector-scan";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;

const sample: readonly Sector[] = [
  { id: "apps", label: "Apps", size: 78.9, tone: "blue" },
  { id: "work", label: "Projects", size: 62.7, tone: "green" },
  { id: "media", label: "Media", size: 70.2, tone: "pink" },
  { id: "system", label: "System", size: 49.8, tone: "slate" },
  { id: "files", label: "Documents", size: 38.6, tone: "rose" },
  { clearable: true, id: "cache", label: "Caches", size: 57.6, tone: "amber" },
];

export default function SectorScanDemo() {
  const [visual, setVisual] = useState<"liquid" | "cells">("liquid");
  const [items, setItems] = useState(sample);
  return (
    <div className="relative grid in-[#poster-root:not([data-gallery-capture])]:min-h-0 min-h-dvh w-full place-items-center px-2 py-4 sm:px-4">
      <SectorScan
        capacity={512}
        className="in-[[data-gallery-capture]]:p-3 in-[[data-gallery-capture]]:[&_[data-sector-meter]]:h-16 in-[[data-gallery-capture]]:[&_button]:min-h-8 in-[[data-gallery-capture]]:[&_footer]:mt-2"
        items={items}
        visual={visual}
        onClear={(ids) => {
          setItems((current) =>
            current.map((item) =>
              ids.includes(item.id) ? { ...item, size: 0 } : item,
            ),
          );
        }}
      />
      <DemoOptionsPanel>
        <DemoOptionButton
          onClick={() => setVisual(visual === "liquid" ? "cells" : "liquid")}
        >
          {visual === "liquid" ? "Show pixels" : "Show liquid"}
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setItems(sample)}>
          Reset sample
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
