"use client";

import ScrollImageReveal, {
  type ScrollImageRevealMask,
} from "@repo/smoothui/components/scroll-image-reveal";
import { useRef, useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

export const fullCanvas = true;

const MASKS = [
  { label: "Wipe", value: "wipe" },
  { label: "Curtain", value: "curtain" },
  { label: "Circle", value: "circle" },
  { label: "Blinds", value: "blinds" },
  { label: "Scale", value: "scale" },
] as const;

export default function ScrollImageRevealDemo() {
  const scroll = useRef<HTMLElement>(null);
  const [mask, setMask] = useState<ScrollImageRevealMask>("circle");

  return (
    <div className="w-full">
      <section
        aria-label="Photo reveal"
        className="focus-ring relative h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-96 min-h-72 w-full overflow-y-auto overscroll-contain outline-none focus-visible:ring-inset"
        ref={scroll}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: allow keyboard access to the nested scroll viewport.
        tabIndex={0}
      >
        <div aria-hidden="true" className="h-[44%]" />
        <ScrollImageReveal
          {...GALLERY_ART.river}
          className="mx-auto aspect-[1.5] w-[calc(100%-3rem)] max-w-lg"
          container={scroll}
          mask={mask}
          offset={["start 0.53", "start -0.23"]}
          parallax={12}
        />
        <div aria-hidden="true" className="h-[54%]" />
      </section>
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
