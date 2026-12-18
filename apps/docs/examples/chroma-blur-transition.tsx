"use client";

import ChromaBlurTransition from "@repo/smoothui/components/chroma-blur-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const ChromaBlurTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["turquoiseFalls", "roseIce"]}
    renderTransition={({ children, className, transitionKey }) => (
      <ChromaBlurTransition className={className} transitionKey={transitionKey}>
        {children}
      </ChromaBlurTransition>
    )}
  />
);

export default ChromaBlurTransitionDemo;
