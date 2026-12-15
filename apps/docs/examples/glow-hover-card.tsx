"use client";

import GlowHover from "@repo/smoothui/components/glow-hover-card";
import { AudioLines, CircleDashed, Layers3 } from "lucide-react";

const shelves = [
  {
    description: "Cards, menus and floating surfaces",
    icon: Layers3,
    title: "Layers",
  },
  {
    description: "Springs, gestures and transitions",
    icon: AudioLines,
    title: "Motion",
  },
  {
    description: "Light, glass and texture",
    icon: CircleDashed,
    title: "Materials",
  },
];

const items = shelves.map(({ title, description, icon: Icon }) => ({
  element: (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-4 sm:min-h-36 sm:gap-4">
      <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
      <div>
        <h2 className="font-medium text-foreground text-sm">{title}</h2>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  ),
  id: title.toLowerCase(),
}));

export default function GlowHoverCardDemo() {
  return (
    <GlowHover
      className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-3"
      glowIntensity={0.1}
      items={items}
      maskSize={340}
    />
  );
}
