"use client";
import TidalGauge from "@repo/smoothui/components/tidal-gauge";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

const step =
  "focus-ring state-transition grid size-11 place-items-center rounded-full bg-card shadow-sm ring-1 ring-border outline-none hover:bg-muted disabled:opacity-40";
export default function WaterLog() {
  const [cups, setCups] = useState(5);
  return (
    <div className="flex flex-col items-center gap-5">
      <TidalGauge
        label="Daily water intake"
        value={cups * 12.5}
        className="size-36 shadow-lg"
      />
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Remove a glass"
          className={step}
          disabled={!cups}
          onClick={() => setCups(cups - 1)}
        >
          <Minus size={17} aria-hidden="true" />
        </button>
        <div role="status" className="grid min-w-24 text-center tabular-nums">
          <strong className="text-lg tracking-tight">{cups * 250} ml</strong>
          <span className="text-muted-foreground text-xs">
            {cups} of 8 glasses
          </span>
        </div>
        <button
          type="button"
          aria-label="Add a glass"
          className={step}
          disabled={cups === 8}
          onClick={() => setCups(cups + 1)}
        >
          <Plus size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
