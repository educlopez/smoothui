"use client";

import RefractedCompare from "@repo/smoothui/components/refracted-compare";
import { IconGripDotsVerticalFill24 } from "nucleo-core-fill-24";
import { useState } from "react";

const TICKS = [100, 200, 300, 400, 500, 600, 700, 800];

export function UiCraftCanvas() {
  const [amount, setAmount] = useState(0.52);

  return (
    <div
      className="relative min-w-0 overflow-hidden border-border border-t bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-primary bg-size-[16px_16px] px-3 pt-10 pb-3 sm:pt-13 sm:pr-6 sm:pb-6 sm:pl-13"
      data-uicraft-canvas=""
    >
      <div
        aria-hidden
        className="absolute top-0 left-0 hidden size-7 place-items-center border-border border-r border-b bg-card font-mono text-[10px] text-muted-foreground sm:grid"
      >
        0
      </div>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-7 overflow-hidden border-border border-b bg-card font-mono text-[9px] text-muted-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:bg-[repeating-linear-gradient(to_right,var(--color-border)_0_1px,transparent_1px_10px)] sm:left-7"
      >
        {TICKS.map((tick) => (
          <span
            className="absolute top-1 -translate-x-1/2"
            style={{ left: tick }}
            key={tick}
          >
            {tick}
          </span>
        ))}
      </div>
      <div
        aria-hidden
        className="absolute top-7 bottom-0 left-0 hidden w-7 overflow-hidden border-border border-r bg-card font-mono text-[9px] text-muted-foreground after:absolute after:inset-y-0 after:right-0 after:w-1 after:bg-[repeating-linear-gradient(to_bottom,var(--color-border)_0_1px,transparent_1px_10px)] sm:block"
      >
        {TICKS.map((tick) => (
          <span
            className="absolute left-1 -translate-y-1/2 -rotate-90"
            style={{ top: tick }}
            key={tick}
          >
            {tick}
          </span>
        ))}
      </div>
      <div className="mx-auto mb-2 flex max-w-3xl justify-between font-medium text-muted-foreground text-xs">
        <span>With UI Craft</span>
        <span>Without UI Craft</span>
      </div>
      <RefractedCompare
        className="relative mx-auto aspect-[8/5] max-w-3xl rounded-xl border border-border shadow-sm"
        description="The same editorial landing page with and without UI Craft."
        first="/brand/ui-craft/landing-without.webp"
        position={amount}
        second="/brand/ui-craft/landing-with.webp"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-border bg-card shadow-sm"
          style={{ left: `clamp(20px, ${amount * 100}%, 100% - 20px)` }}
        >
          <IconGripDotsVerticalFill24 className="size-4" />
        </span>
        <input
          aria-label="Compare the landing page with and without UI Craft"
          aria-valuetext={`${Math.round(amount * 100)}% with UI Craft`}
          className="focus-ring absolute inset-0 size-full cursor-ew-resize appearance-none bg-transparent outline-none focus-visible:ring-inset [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:size-px [&::-webkit-slider-thumb]:appearance-none"
          max={1}
          min={0}
          onChange={(event) => setAmount(event.currentTarget.valueAsNumber)}
          step={0.01}
          type="range"
          value={amount}
        />
      </RefractedCompare>
    </div>
  );
}
