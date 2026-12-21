"use client";

import ShaderRevealNoiseTransition from "@repo/smoothui/components/shader-reveal-noise-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const ShaderRevealNoiseTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["cloudForest", "roseIce"]}
    renderTransition={({ children, className, transitionKey }) => (
      <ShaderRevealNoiseTransition
        className={className}
        transitionKey={transitionKey}
      >
        {children}
      </ShaderRevealNoiseTransition>
    )}
  />
);

export default ShaderRevealNoiseTransitionDemo;
