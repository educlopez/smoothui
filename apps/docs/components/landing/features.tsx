"use client";

import { VividLeadCard } from "@docs/components/illustrations/illustration-card";
import { AccentVeil } from "@docs/components/landing/accent-veil";
import { ArtworkPattern } from "@docs/components/landing/artwork-pattern";
import { HomeIllustration } from "@docs/components/landing/home-illustrations";
import { ReactLogo } from "@docs/components/landing/logos/react-logo";
import { ShadcnLogo } from "@docs/components/landing/logos/shadcn-logo";
import { TailwindLogo } from "@docs/components/landing/logos/tailwind-logo";
import { SectionHeader } from "@docs/components/landing/section-header";
import { FloatingCoffee } from "@docs/components/mascot/floating-coffees";
import { cn } from "@repo/shadcn-ui/lib/utils";
import Link from "next/link";
import type { ComponentType } from "react";
import { useState } from "react";

const lead = {
  description:
    "Every component ships with motion built in — powered by Motion and GSAP, tuned for spring physics, and fully reduced-motion aware.",
  title: "Smooth animations",
};

// White card on the pink band. No hover fill: these cards are not links.
const cardBase =
  "group relative flex flex-col rounded-2xl border bg-card p-6 shadow-sm";

const CardHeading = ({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) => (
  <>
    <div className="flex items-center gap-2">
      <Icon className="size-4" />
      <h3 className="font-semibold text-base text-foreground tracking-tight">
        {title}
      </h3>
    </div>
    <p className="mt-1.5 text-muted-foreground text-sm">{description}</p>
  </>
);

function FeatureDetail({ scene }: { scene: "tokens" | "install" }) {
  const [active, setActive] = useState(false);
  return (
    <div
      className="relative mb-5"
      onPointerEnter={(e) => setActive(e.pointerType === "mouse")}
      onPointerLeave={() => setActive(false)}
    >
      <HomeIllustration scene={scene} active={active} />
    </div>
  );
}

export function Features() {
  const [motionActive, setMotionActive] = useState(false);

  return (
    <section className="relative bg-background px-8 py-24 transition">
      <SectionHeader
        align="left"
        description="React, Motion and Tailwind tokens. The source lands in your project, so nothing is hidden in a package."
        title="Motion you can read in the source"
      />
      <div className="relative mt-16 grid w-full gap-4 md:grid-cols-2 lg:grid-cols-4 lg:items-start">
        <FloatingCoffee
          outfit="frappuccino"
          angle={-16}
          className="pointer-events-none absolute -top-18 right-7 z-10 hidden size-26 rotate-12 md:block"
        />
        <VividLeadCard
          background={<AccentVeil grain={0.29} speed={0.55} warmth={0.93} />}
          caption={
            <>
              <h3 className="mb-2 font-semibold text-lg tracking-tight">
                <Link
                  className="rounded focus-visible:outline-2 focus-visible:outline-ring"
                  href="/docs/components"
                >
                  {lead.title}
                </Link>
              </h3>
              <p className="max-w-md text-muted-foreground text-sm">
                {lead.description}
              </p>
            </>
          }
          className="md:col-span-2 lg:col-span-2 lg:row-span-2 lg:self-stretch"
          onHoverEnd={() => setMotionActive(false)}
          onHoverStart={() => setMotionActive(true)}
          pattern={<ArtworkPattern variant="squares" />}
          stage="features"
        >
          <HomeIllustration active={motionActive} scene="motion" transparent />
        </VividLeadCard>

        <div className={cn(cardBase, "lg:col-span-2")}>
          <HomeIllustration className="mb-5" scene="react" />
          <CardHeading
            description="Server Components, TypeScript and hooks throughout — built for React 19."
            icon={ReactLogo}
            title="Modern React"
          />
        </div>

        <div className={cardBase}>
          <FeatureDetail scene="tokens" />
          <CardHeading
            description="The latest utility-first engine, with a unified token spine."
            icon={TailwindLogo}
            title="Tailwind CSS v4"
          />
        </div>

        <div className={cn(cardBase, "self-stretch")}>
          <FeatureDetail scene="install" />
          <CardHeading
            description="Drops into any shadcn project — same patterns, one command."
            icon={ShadcnLogo}
            title="shadcn compatible"
          />
        </div>
      </div>
    </section>
  );
}
