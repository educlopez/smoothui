"use client";

import DustAway from "@repo/smoothui/components/dust-away";
import { RotateCcw, Wind } from "lucide-react";
import { useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

export default function DustAwayDemo() {
  const [active, setActive] = useState(false);
  const [finished, setFinished] = useState(false);
  return (
    <div className="grid min-h-80 w-full place-items-center overflow-clip px-6 py-8">
      <div className="grid w-full max-w-[14rem] justify-items-center gap-4">
        <DustAway
          active={active}
          className="aspect-square rounded-2xl"
          onComplete={() => setFinished(true)}
          {...GALLERY_ART.striatedDunes}
        />
        <button
          aria-disabled={active && !finished}
          className="focus-ring state-transition flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 font-medium text-primary-foreground text-sm outline-none hover:bg-secondary aria-disabled:cursor-default aria-disabled:opacity-65"
          onClick={() => {
            if (active && !finished) {
              return;
            }
            setFinished(false);
            setActive(!active);
          }}
          type="button"
        >
          {finished ? (
            <RotateCcw aria-hidden="true" size={15} />
          ) : (
            <Wind aria-hidden="true" size={15} />
          )}
          {finished ? "Restore image" : "Dissolve image"}
        </button>
      </div>
    </div>
  );
}
