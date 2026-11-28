"use client";

import { type ReactNode, type RefObject, useRef } from "react";

export function ExperimentCanvas({
  children,
  controls,
}: {
  children: (boundsRef: RefObject<HTMLDivElement | null>) => ReactNode;
  controls: ReactNode;
}) {
  const boundsRef = useRef<HTMLDivElement>(null);
  return (
    <div
      className="relative isolate grid in-[#poster-root]:min-h-56 min-h-dvh w-full place-items-center overflow-clip"
      data-experiment-canvas=""
      ref={boundsRef}
    >
      {children(boundsRef)}
      <div className="pointer-events-none absolute inset-x-4 bottom-6 z-10 flex in-[#poster-root]:hidden justify-end [&>*]:pointer-events-auto">
        {controls}
      </div>
    </div>
  );
}
