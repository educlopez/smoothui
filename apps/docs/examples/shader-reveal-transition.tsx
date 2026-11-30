"use client";

import ShaderRevealTransition, {
  type ShaderRevealVariant,
} from "@repo/smoothui/components/shader-reveal-transition";
import { useState } from "react";
import { DemoOptionSelect } from "./demo-options";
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
      artwork={["dunes", "meadow"]}
      renderTransition={({ children, className, transitionKey }) => (
        <ShaderRevealTransition
          className={className}
          transitionKey={transitionKey}
          variant={variant}
        >
          {children}
        </ShaderRevealTransition>
      )}
      toolbar={
        <DemoOptionSelect
          label="Effect"
          onChange={(event) => {
            const next = VARIANTS.find(
              ({ value }) => value === event.currentTarget.value
            );
            if (next) {
              setVariant(next.value);
            }
          }}
          options={VARIANTS}
          value={variant}
        />
      }
    />
  );
};

export default ShaderRevealTransitionDemo;
