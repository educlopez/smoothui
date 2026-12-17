"use client";

import HolographicFoil from "@repo/smoothui/components/holographic-foil";
import { holographicFoilCard } from "../shared/holographic-foil-card";

export default function HolographicFoilCanvasDemo() {
  return (
    <HolographicFoil
      alt={holographicFoilCard.alt}
      image={holographicFoilCard.src}
      preset="bursts"
      sheenSpeed={1.1}
      tilt={false}
      width={190}
    />
  );
}
