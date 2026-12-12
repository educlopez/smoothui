"use client";

import PrismSweepTransition from "@repo/smoothui/components/prism-sweep-transition";
import { GALLERY_ART } from "./shared/gallery-art";
import { TransitionDemoFrame } from "./transition-demo-frame";

const PrismSweepTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["canyon", "river"]}
    renderTransition={({ children, className, transitionKey }) => (
      <PrismSweepTransition
        className={className}
        direction="left"
        duration={1500}
        transitionKey={transitionKey}
      >
        <div className="relative">
          {children}
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-smooth-1000/15 font-semibold text-4xl text-on-brand tracking-tighter drop-shadow-sm sm:text-6xl">
            {transitionKey === GALLERY_ART.canyon.src ? "Canyon" : "River"}
          </div>
        </div>
      </PrismSweepTransition>
    )}
  />
);

export default PrismSweepTransitionDemo;
