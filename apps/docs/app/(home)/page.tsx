import { AISection } from "@docs/components/landing/ai-section";
import {
  BlockCategories,
  TemplateShowcase,
} from "@docs/components/landing/block-categories";
import { ComponentsSlideshow } from "@docs/components/landing/components-slideshow";
import { ExploreSections } from "@docs/components/landing/explore-sections";
import { FaqSchema } from "@docs/components/landing/faq-schema";
import { FAQ } from "@docs/components/landing/faqs";
import { Features } from "@docs/components/landing/features";
import Footer from "@docs/components/landing/footer";
import { Hero } from "@docs/components/landing/hero";
import { SkillsSection } from "@docs/components/landing/skills-section";
import { SoundPreview } from "@docs/components/landing/sound-preview";
import { WhatTheySay } from "@docs/components/landing/what-they-say";
import { getProjects } from "@docs/lib/projects";
import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    types: { "text/markdown": "/home.md" },
  },
};

function LandingBand({
  children,
  muted = false,
}: {
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <div className={muted ? "w-full bg-primary" : "w-full bg-background"}>
      <div
        className="mx-auto w-(--landing-measure) [&>section]:bg-transparent [&>section]:px-0 [&>section]:py-16 md:[&>section]:py-24"
        data-landing-rail=""
      >
        {children}
      </div>
    </div>
  );
}

function SectionSkeleton({ minHeight = "400px" }: { minHeight?: string }) {
  return (
    <div
      className="flex w-full animate-pulse items-center justify-center bg-background"
      style={{ minHeight }}
    >
      <div className="h-8 w-32 rounded-md bg-muted" />
    </div>
  );
}

export default async function Home() {
  const projects = await getProjects();

  return (
    <>
      <FaqSchema />
      <div className="w-full bg-background">
        <Hero background="ember" />
        <div
          className="mx-auto w-(--landing-measure) [&>section]:bg-transparent [&>section]:px-0 [&>section]:py-16 md:[&>section]:py-24"
          data-landing-rail=""
        >
          <Suspense fallback={<SectionSkeleton minHeight="600px" />}>
            <ComponentsSlideshow />
          </Suspense>
          <ExploreSections />
        </div>
      </div>
      <LandingBand muted>
        <Features />
      </LandingBand>
      <LandingBand>
        <BlockCategories />
      </LandingBand>
      <LandingBand>
        <TemplateShowcase />
      </LandingBand>
      <LandingBand muted>
        <AISection />
      </LandingBand>
      <LandingBand>
        <SkillsSection />
      </LandingBand>
      <LandingBand>
        <SoundPreview />
      </LandingBand>
      <LandingBand muted>
        <Suspense fallback={<SectionSkeleton minHeight="700px" />}>
          <WhatTheySay />
        </Suspense>
      </LandingBand>
      <LandingBand>
        <FAQ />
      </LandingBand>
      <Footer landing projects={projects} showOssBadge />
    </>
  );
}
