"use client";
import BloodTransition from "@repo/smoothui/components/blood-transition";
import { TransitionDemoFrame } from "./transition-demo-frame";

const BloodTransitionDemo = () => (
  <TransitionDemoFrame
    artwork={["redEscarpment", "glacier"]}
    renderTransition={({ children, className, transitionKey }) => (
      <BloodTransition className={className} transitionKey={transitionKey}>
        {children}
      </BloodTransition>
    )}
  />
);

export default BloodTransitionDemo;
