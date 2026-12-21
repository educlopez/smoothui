"use client";

import StepLayers from "@repo/smoothui/components/step-layers";
import { CheckCircle2, CodeXml, GitBranch } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const lines = [72, 53, 85, 62, 71, 35];
const steps = [
  {
    content: (
      <div className="space-y-1">
        <span className="block font-semibold text-xs">Import repository</span>
        {lines.slice(0, 3).map((width) => (
          <span
            key={width}
            className="block h-1 rounded-full bg-muted-foreground/30"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    ),
    id: "import",
    label: "Import repository",
    mark: <GitBranch aria-hidden="true" />,
  },
  {
    content: (
      <div className="space-y-1.5">
        <span className="block font-semibold text-xs">Prepare build</span>
        {lines.map((width, index) => (
          <span
            key={width}
            className={
              index % 3 === 0
                ? "block h-0.5 rounded-full bg-brand/75"
                : "block h-0.5 rounded-full bg-muted-foreground/30"
            }
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    ),
    id: "build",
    label: "Build project",
    mark: <CodeXml aria-hidden="true" />,
  },
  {
    content: (
      <div className="space-y-1">
        <span className="block font-semibold text-xs">Deployment ready</span>
        <span className="text-[10px] text-green-ink">
          Production · Verified
        </span>
      </div>
    ),
    id: "publish",
    label: "Deployment ready",
    mark: <CheckCircle2 aria-hidden="true" />,
  },
];
export default function StepLayersDemo() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      return;
    }
    const timer = window.setInterval(
      () => setActive((value) => (value + 1) % steps.length),
      1550,
    );
    return () => window.clearInterval(timer);
  }, [reduced]);
  return <StepLayers steps={steps} activeIndex={active} />;
}
