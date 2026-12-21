"use client";

import DustAway from "@repo/smoothui/components/dust-away";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

export const fullCanvas = true;

export default function DustAwayDemo() {
  const [active, setActive] = useState(false);
  const [finished, setFinished] = useState(false);
  return (
    <div className="grid min-h-[var(--demo-stage-height,20rem)] w-full place-items-center overflow-clip px-6 py-5">
      <button
        aria-disabled={active}
        aria-label="Dissolve image"
        className="focus-ring block w-full max-w-56 cursor-pointer rounded-2xl outline-none aria-disabled:cursor-default"
        onClick={() => {
          if (!active) {
            setActive(true);
          }
        }}
        type="button"
      >
        <DustAway
          active={active}
          className="aspect-square rounded-2xl"
          onComplete={() => setFinished(true)}
          {...GALLERY_ART.striatedDunes}
        />
      </button>
      <DemoOptionsPanel>
        <DemoOptionButton
          disabled={!finished}
          onClick={() => {
            setFinished(false);
            setActive(false);
          }}
        >
          Restore image
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
