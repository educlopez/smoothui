"use client";

import ShaderRevealTransition, {
  type ShaderRevealVariant,
} from "@repo/smoothui/components/shader-reveal-transition";
import { useState } from "react";
import { demoOptionPill } from "./demo-options";
import { TransitionDemoFrame } from "./transition-demo-frame";

const VARIANTS: { label: string; value: ShaderRevealVariant }[] = [
  { label: "Noise", value: "noise" },
  { label: "Zoom", value: "zoom" },
  { label: "Circle", value: "circle" },
  { label: "Wipe", value: "wipe" },
  { label: "Luma", value: "luma" },
  { label: "Planetary", value: "planetary" },
  { label: "Stripes", value: "stripes" },
  { label: "Push", value: "push" },
];

const ShaderRevealTransitionDemo = () => {
  const [variant, setVariant] = useState<ShaderRevealVariant>("noise");

  return (
    <TransitionDemoFrame
      renderTransition={({ children, className, transitionKey }) => (
        <ShaderRevealTransition
          className={className}
          transitionKey={transitionKey}
          variant={variant}
        >
          {children}
        </ShaderRevealTransition>
      )}
      scene="editorial"
      toolbar={VARIANTS.map((item) => (
        <button
          aria-pressed={variant === item.value}
          className={demoOptionPill}
          key={item.value}
          onClick={() => setVariant(item.value)}
          type="button"
        >
          {item.label}
        </button>
      ))}
    />
  );
};

export default ShaderRevealTransitionDemo;
