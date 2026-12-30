"use client";

import PitchesTemplate from "@repo/smoothui/templates/pitches-template";

/**
 * An editorial desk owns the viewport, so this fills it. The `md` floor gives the
 * block preview iframe a height to measure; on a phone `h-dvh` alone is right.
 */
const Example = () => (
  <div className="h-dvh w-full md:min-h-[900px]">
    <PitchesTemplate />
  </div>
);

export default Example;
