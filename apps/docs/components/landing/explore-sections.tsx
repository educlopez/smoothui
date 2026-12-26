"use client";

import { HomeIllustration } from "@docs/components/landing/home-illustrations";
import { SectionHeader } from "@docs/components/landing/section-header";
import Link from "next/link";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";
import { useState } from "react";

const SECTIONS = [
  {
    description: "Accessible controls and inputs you can build on.",
    scene: "primitives",
    title: "Primitives",
  },
  {
    description: "Motion-ready pieces for your React app.",
    scene: "components",
    title: "Components",
  },
  {
    description: "Pre-built sections for landing pages and products.",
    scene: "blocks",
    title: "Blocks",
  },
  {
    description: "Complete starter pages you can make your own.",
    scene: "templates",
    title: "Templates",
  },
] as const;

export function ExploreSections() {
  const [active, setActive] = useState<
    (typeof SECTIONS)[number]["scene"] | null
  >(null);

  return (
    <section className="@container relative bg-background px-8 py-24 transition">
      <SectionHeader
        align="left"
        description="Primitives, components, blocks and templates. Pick where to start."
        title={
          <>
            Browse Smooth<span className="text-brand-ink">UI</span>
          </>
        }
      />
      <div className="mt-12 grid @5xl:grid-cols-4 @xl:grid-cols-2 gap-3">
        {SECTIONS.map(({ scene, title, description }) => (
          <div
            className="group state-transition relative min-w-0 rounded-2xl border border-border bg-card p-1.5 hover:border-foreground/30"
            key={scene}
          >
            <HomeIllustration
              active={active === scene}
              className="min-h-46"
              scene={scene}
            />
            <div className="p-3">
              <h3 className="font-semibold text-sm">
                <Link
                  className="rounded-md after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:outline-offset-2"
                  href={`/docs/${scene}`}
                  onBlur={() => setActive(null)}
                  onFocus={() => setActive(scene)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      setActive(scene);
                    }
                  }}
                  onPointerLeave={() => setActive(null)}
                >
                  {title}
                  <IconArrowUpRightFill24
                    aria-hidden
                    className="float-right size-4 text-muted-foreground"
                  />
                </Link>
              </h3>
              <p className="mt-1 text-muted-foreground text-sm">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
