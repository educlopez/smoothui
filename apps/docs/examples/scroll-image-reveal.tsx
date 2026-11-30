"use client";

import ScrollImageReveal, {
  type ScrollImageRevealMask,
} from "@repo/smoothui/components/scroll-image-reveal";
import { useRef, useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const MASKS = [
  { label: "Wipe", value: "wipe" },
  { label: "Curtain", value: "curtain" },
  { label: "Circle", value: "circle" },
  { label: "Blinds", value: "blinds" },
  { label: "Scale", value: "scale" },
] as const;

export default function ScrollImageRevealDemo() {
  const scroll = useRef<HTMLDivElement>(null);
  const [mask, setMask] = useState<ScrollImageRevealMask>("circle");

  return (
    <div className="w-full max-w-lg">
      <div
        aria-label="Photo reveal"
        className="focus-ring relative h-72 overflow-y-auto overscroll-contain rounded-xl outline-none"
        ref={scroll}
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: allow keyboard access to the nested scroll viewport.
        tabIndex={0}
      >
        <div aria-hidden="true" className="h-20" />
        <ScrollImageReveal
          {...GALLERY_ART.river}
          className="h-52 w-full"
          container={scroll}
          mask={mask}
          offset={["start 0.8", "end 0.75"]}
          parallax={18}
        />
        <div aria-hidden="true" className="h-36" />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Mask"
          onChange={(event) => {
            const selected = MASKS.find(
              ({ value }) => value === event.currentTarget.value
            );
            if (selected) {
              setMask(selected.value);
              scroll.current?.scrollTo({ top: 0 });
            }
          }}
          options={MASKS}
          value={mask}
        />
      </DemoOptionsPanel>
    </div>
  );
}
