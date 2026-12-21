"use client";

import SvgDrawOnScroll from "@repo/smoothui/components/svg-draw-on-scroll";
import { useRef } from "react";

const SIGNATURE_PATH =
  "M5,60 C20,10 35,90 50,50 C65,10 75,90 95,55 C105,40 110,60 95,60";

export const fullCanvas = true;

export default function SvgDrawOnScrollDemo() {
  const scrollRef = useRef<HTMLElement>(null);

  return (
    <div className="relative w-full overflow-clip">
      <section
        // `relative` is load-bearing: Motion walks `offsetParent` from the
        // target up to the scroll container, so the container has to be one.
        // Without it the offsets are shifted by the panel's distance down the
        // document and the range no longer matches what you see.
        className="focus-ring relative h-[var(--demo-stage-height,24rem)] overflow-y-auto overscroll-contain outline-none focus-visible:ring-inset"
        aria-label="Scroll to draw the line"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to focus the independently scrolling demo surface.
        tabIndex={0}
        ref={scrollRef}
      >
        {/* Lead-in sized so the stroke is still at zero when the panel is at
            rest, and tall enough that the whole ["start 0.9", "end 0.6"] range
            fits inside the available scroll — the line now finishes drawing
            while the artwork is still mid-panel, not on its way out. */}
        <div className="flex h-[var(--demo-stage-height,24rem)] items-center justify-center px-6">
          <span className="text-muted-foreground text-xs">Scroll to draw</span>
        </div>

        <div className="px-6">
          <SvgDrawOnScroll
            className="h-44 w-full text-brand"
            container={scrollRef}
            marker={
              <span className="block size-3.5 rounded-full bg-brand shadow-black/20 shadow-md ring-2 ring-background" />
            }
            path={SIGNATURE_PATH}
            strokeWidth={3}
            viewBox="0 0 110 100"
          />
        </div>

        <div className="h-[var(--demo-stage-height,24rem)]" />
      </section>
    </div>
  );
}
