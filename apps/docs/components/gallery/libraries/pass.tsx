"use client";
import HolographicFoil from "@repo/smoothui/components/holographic-foil";
import { useState } from "react";

const materials = ["aurora", "gold", "oil", "prism"] as const;
const angles = Array.from({ length: 44 }, (_, i) => (i * 180) / 44);
export default function MemberPass() {
  const [index, setIndex] = useState(0);
  return (
    <button
      type="button"
      className="focus-ring w-[84%] max-w-80 rounded-2xl text-left outline-none"
      onClick={() => setIndex((index + 1) % materials.length)}
      aria-label={`Change pass finish, current: ${materials[index]}`}
    >
      <HolographicFoil
        pattern={materials[index]}
        intensity={0.96}
        className="aspect-[1.65] text-on-brand"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 300 180"
          className="absolute inset-0 size-full"
          fill="none"
          stroke="currentColor"
          strokeWidth=".65"
        >
          {angles.map((a) => (
            <ellipse
              key={a}
              cx="242"
              cy="90"
              rx="39"
              ry="113"
              transform={`rotate(${a} 242 90)`}
              opacity=".62"
            />
          ))}
        </svg>
        <span className="relative flex h-full flex-col items-start justify-between bg-linear-to-r from-foreground via-35% via-foreground/90 to-65% to-transparent p-5 text-background">
          <span className="font-semibold text-2xl tracking-tighter">Forma</span>
          <span className="flex flex-col gap-1 font-mono text-xs uppercase tracking-widest">
            <span>Member 0842</span>
            <span className="text-[10px]">{materials[index]} edition</span>
          </span>
        </span>
      </HolographicFoil>
    </button>
  );
}
