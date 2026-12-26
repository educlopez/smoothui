"use client";

import KineticTypeScroll from "@repo/smoothui/components/kinetic-type-scroll";
import { useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

const WORDS = [
  "Design",
  "moves",
  "with",
  "intent",
  "and",
  "breathes",
  "on",
  "scroll",
];

export default function KineticTypeScrollDemo() {
  const containerRef = useRef<HTMLElement>(null);
  const [runId, setRunId] = useState(0);

  const handleReplay = () => {
    containerRef.current?.scrollTo({ behavior: "instant", top: 0 });
    setRunId((id) => id + 1);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 px-4 py-6">
      <div className="relative w-full overflow-hidden rounded-2xl border border-foreground/12 bg-background">
        <section
          aria-label="Kinetic text"
          className="focus-ring relative h-96 overflow-y-auto overscroll-contain outline-none [overflow-anchor:none] focus-visible:ring-inset"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to scroll this independently of the page
          tabIndex={0}
          ref={containerRef}
        >
          {/* 48px of travel either side of center. Leave 14% of the wave
              outside each end so the first and last words land on their peaks. */}
          <div className="box-content h-full px-6 py-12">
            <KineticTypeScroll
              className="mx-auto h-full max-w-xl content-center font-semibold text-4xl text-foreground leading-[1.15] tracking-tight sm:text-6xl"
              container={containerRef}
              dimRange={[0.64, 1]}
              key={runId}
              liftRange={[0, -14]}
              offset={["start 0.175", "start -0.175"]}
              scaleRange={[0.92, 1.16]}
              trackingRange={[-1, 3]}
              weightRange={[400, 900]}
              words={WORDS}
            />
          </div>
        </section>
      </div>

      <DemoOptionsPanel>
        <DemoOptionButton onClick={handleReplay}>Reset scroll</DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
