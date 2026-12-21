"use client";

import ShaderRevealPushTransition from "@repo/smoothui/components/shader-reveal-push-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const ShaderRevealPushTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["mirroredPeak", "autumnPath"]}
    renderTransition={({ children, className, transitionKey }) => (
      <ShaderRevealPushTransition
        className={className}
        transitionKey={transitionKey}
      >
        {children}
      </ShaderRevealPushTransition>
    )}
  />
);

export default ShaderRevealPushTransitionDemo;
