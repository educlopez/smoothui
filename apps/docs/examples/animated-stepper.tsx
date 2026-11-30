"use client";

import AnimatedStepper from "@repo/smoothui/components/animated-stepper";
import { useState } from "react";

const steps = [
  { label: "Account" },
  { label: "Profile" },
  { label: "Preferences" },
  { label: "Complete" },
];

export default function AnimatedStepperDemo() {
  const [currentStep, setCurrentStep] = useState(0);

  return (
    <div className="mx-auto w-full max-w-md px-4">
      <AnimatedStepper
        allowClickNavigation
        currentStep={currentStep}
        onStepChange={setCurrentStep}
        steps={steps}
      />
    </div>
  );
}
