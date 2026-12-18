"use client";

import { Globe } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const MARKS = {
  "canva.com": "/brand/source-marks/canva.png",
  "duolingo.com": "/brand/source-marks/duolingo.png",
  "linear.app": "/examples/dynamic-island/linear.png",
  "ramp.com": "/brand/source-marks/ramp.png",
  "strava.com": "/brand/source-marks/strava.png",
} as const;

export function SourceMark({ domain }: { domain: keyof typeof MARKS }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const src = MARKS[domain];
  if (failedSrc === src) {
    return <Globe aria-hidden="true" className="size-full p-0.5" />;
  }

  return (
    <Image
      alt=""
      className="size-full object-cover"
      draggable={false}
      height={32}
      onError={() => setFailedSrc(src)}
      src={src}
      unoptimized
      width={32}
    />
  );
}
