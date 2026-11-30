"use client";

import type { FloatingNavbarItem } from "@repo/smoothui/components/floating-navbar";
import FloatingNavbar from "@repo/smoothui/components/floating-navbar";
import { Home, Layers, Settings, Sparkles } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

const NAV_ITEMS: FloatingNavbarItem[] = [
  { icon: <Home className="size-4" />, id: "home", label: "Home" },
  { icon: <Layers className="size-4" />, id: "features", label: "Features" },
  {
    icon: <Sparkles className="size-4" />,
    id: "pricing",
    label: "Pricing",
  },
  {
    icon: <Settings className="size-4" />,
    id: "settings",
    label: "Settings",
  },
];

const IMAGES = [
  GALLERY_ART.cove,
  GALLERY_ART.river,
  GALLERY_ART.alpine,
  GALLERY_ART.coast,
];

export default function FloatingNavbarDemo() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState("home");

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="relative h-80 overflow-hidden rounded-2xl border border-foreground/10 bg-muted/30">
        <FloatingNavbar
          activeId={activeId}
          containerRef={scrollRef}
          items={NAV_ITEMS}
          onActiveChange={(id) => {
            setActiveId(id);
            const scroll = scrollRef.current;
            const index = NAV_ITEMS.findIndex((item) => item.id === id);
            const target =
              scroll?.querySelectorAll<HTMLElement>("[data-nav-photo]")[index];
            if (target) {
              scroll?.scrollTo({ top: Math.max(0, target.offsetTop - 80) });
            }
          }}
        />
        <div className="relative h-full overflow-y-auto" ref={scrollRef}>
          <div className="flex flex-col gap-4 px-6 pt-20 pb-10">
            {IMAGES.map((photo) => (
              <div
                data-nav-photo=""
                className="relative aspect-[16/8] overflow-hidden rounded-xl"
                key={photo.src}
              >
                <Image
                  {...photo}
                  className="object-cover"
                  fill
                  sizes="(min-width: 640px) 480px, 100vw"
                  unoptimized
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
