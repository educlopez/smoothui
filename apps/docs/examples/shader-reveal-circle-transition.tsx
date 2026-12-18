"use client";

import ShaderRevealCircleTransition from "@repo/smoothui/components/shader-reveal-circle-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const ShaderRevealCircleTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["coastalCurve", "glacierFace"]}
    renderTransition={({ children, className, transitionKey }) => (
      <ShaderRevealCircleTransition
        className={className}
        transitionKey={transitionKey}
      >
        {children}
      </ShaderRevealCircleTransition>
    )}
  />
);

export default ShaderRevealCircleTransitionDemo;
