"use client";

export const fullCanvas = true;

import InfiniteSlider from "@repo/smoothui/components/infinite-slider";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

const STUDIOS = [
  {
    facet: "m18 11 3 0v9h-3z",
    mark: "M3 5h18v3H3zm0 6h13v3H3zm0 6h8v3H3z",
    name: "Fieldwork",
  },
  {
    facet: "m14 9 3-3 5 12h-4z",
    mark: "m3 18 7-12 7 12h-4l-3-5-3 5z",
    name: "Northline",
  },
  {
    facet: "M13 13h7v7h-7z",
    mark: "M4 4h7v16H4zm9 0h7v7h-7z",
    name: "Monograph",
  },
  {
    facet: "M16 19a7 7 0 1 0-7-7h7z",
    mark: "M8 5a7 7 0 1 0 7 7H8z",
    name: "Tandem",
  },
  {
    facet: "m3 18 4-4 4 4-4 4z",
    mark: "M3 3h7v7H3zm11 0h7v7h-7zm0 11h7v7h-7z",
    name: "Offgrid",
  },
  {
    facet: "m12 2 10 10h-5L12 7z",
    mark: "M12 2 22 12 12 22 2 12z M12 7 7 12 12 17 17 12z",
    name: "Aperture",
  },
] as const;

export default function InfiniteSliderDemo() {
  const [reverse, setReverse] = useState(false);
  const [paused, setPaused] = useState(false);

  return (
    <div className="grid min-h-[var(--demo-stage-height,14rem)] w-full content-center">
      <InfiniteSlider
        className="mask-x-from-80%"
        gap={32}
        paused={paused}
        reverse={reverse}
        speed={64}
        speedOnHover={0}
      >
        {STUDIOS.map(({ name, mark, facet }) => (
          <div
            className="flex h-16 shrink-0 items-center gap-2.5 whitespace-nowrap text-foreground"
            key={name}
          >
            <svg aria-hidden="true" className="size-8" viewBox="0 0 24 24">
              <path className="fill-current" d={mark} fillRule="evenodd" />
              <path className="fill-current opacity-45" d={facet} />
            </svg>
            <span className="font-allo-display font-semibold text-xl tracking-tight">
              {name}
            </span>
          </div>
        ))}
      </InfiniteSlider>
      <DemoOptionsPanel>
        <DemoOptionButton
          aria-pressed={reverse}
          onClick={() => setReverse((value) => !value)}
        >
          Reverse direction
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setPaused((value) => !value)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
