"use client";

import ShaderRevealZoomTransition from "@repo/smoothui/components/shader-reveal-zoom-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const ShaderRevealZoomTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["cove", "terracotta"]}
    renderTransition={({ children, className, transitionKey }) => (
      <ShaderRevealZoomTransition
        className={className}
        transitionKey={transitionKey}
      >
        {children}
      </ShaderRevealZoomTransition>
    )}
  />
);

export default ShaderRevealZoomTransitionDemo;
