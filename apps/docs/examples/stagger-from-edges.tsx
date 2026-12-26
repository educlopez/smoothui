"use client";

import StaggerFromEdges from "@repo/smoothui/components/stagger-from-edges";

export default function StaggerFromEdgesDemo() {
  return (
    <div className="grid min-h-56 w-full place-items-center px-4 text-center">
      <StaggerFromEdges className="font-allo-display font-semibold text-[clamp(1.5rem,8vw,2.25rem)] tracking-tight">
        Meet in the middle.
      </StaggerFromEdges>
    </div>
  );
}
