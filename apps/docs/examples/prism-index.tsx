"use client";

import PrismIndex from "@repo/smoothui/components/prism-index";
import { useState } from "react";

const components = [
  "Button",
  "Glass panel",
  "Loupe",
  "Menu",
  "Page control",
  "Range",
  "Segmented control",
  "Slider",
  "Switch",
  "Tab bar",
];
const items = components.map((label) => ({ label, value: label }));
const sections = ["Playground", "Code", "Examples", "API", "Accessibility"];
const toc = sections.map((label) => ({ label, value: label }));

export default function PrismIndexDemo() {
  const [selected, setSelected] = useState("Loupe");
  const [chapter, setChapter] = useState("Playground");
  return (
    <div className="dark w-full max-w-[500px]">
      <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-3 rounded-2xl bg-background px-6 py-6 sm:gap-8 sm:px-8">
        <div>
          <div className="mb-1 px-2.5 font-medium text-foreground text-xs">
            Components
          </div>
          <PrismIndex
            aria-label="Components"
            current={selected}
            items={items}
            onSelect={setSelected}
            restingLens
          />
        </div>
        <div>
          <div className="mb-1 px-2.5 font-medium text-foreground text-xs">
            On this page
          </div>
          <PrismIndex
            aria-label="On this page"
            current={chapter}
            items={toc}
            onSelect={setChapter}
          />
        </div>
      </div>
    </div>
  );
}
