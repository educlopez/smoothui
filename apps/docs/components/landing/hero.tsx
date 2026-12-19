"use client";

import { AgentLinks } from "@docs/components/landing/agent-links";
import { HeroComponentArchive } from "@docs/components/landing/hero-component-archive";
import { HeroDither } from "@docs/components/landing/hero-dither";
import { HeroStage } from "@docs/components/landing/hero-stage";
import { Button } from "@docs/components/smoothbutton";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";

const BACKGROUND_SRC = "/hero/pink-dunes.jpg";

export function Hero({
  background = "refraction",
}: {
  background?: "ember" | "refraction";
} = {}) {
  const ember = background === "ember";
  if (!ember) {
    preload(BACKGROUND_SRC, { as: "image", fetchPriority: "high" });
  }
  const bandRef = useRef<HTMLDivElement>(null);
  const [band, setBand] = useState({ height: 0, width: 0 });
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (ember) {
      return;
    }
    const node = bandRef.current;
    if (!node) {
      return;
    }
    const measure = () => {
      const box = node.getBoundingClientRect();
      setBand({
        height: Math.max(1, Math.round(box.height)),
        width: Math.max(1, Math.round(box.width)),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ember]);

  return (
    <section className="relative overflow-hidden bg-background" ref={heroRef}>
      {ember ? null : (
        <div
          aria-hidden
          className="landing-accent-art pointer-events-none absolute inset-0 opacity-70 [mask-image:linear-gradient(to_bottom,transparent_2%,black_20%,black_72%,transparent_100%)] dark:opacity-80"
          ref={bandRef}
        >
          <Image
            alt=""
            className="size-full object-cover object-bottom"
            height={1024}
            src={BACKGROUND_SRC}
            unoptimized
            width={1024}
          />
          {band.width > 1 ? (
            <HeroDither
              height={band.height}
              interactionRef={heroRef}
              src={BACKGROUND_SRC}
              width={band.width}
            />
          ) : null}
        </div>
      )}

      <div className="pt-20 pb-10 md:pt-28 md:pb-20 lg:pt-36">
        <div className="relative">
          <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
            <h1 className="text-balance font-allo-display font-semibold text-4xl text-foreground leading-[1.05] tracking-tight sm:text-[3.25rem]">
              React components.
              <span className="mt-1 block">Made to move.</span>
            </h1>

            <p className="mt-5 max-w-xl text-balance text-base text-muted-foreground leading-relaxed">
              Animated React components for shadcn/ui. Try them live and install
              the source in one command.
            </p>

            <AgentLinks />

            <Button asChild className="mt-4" size="lg" variant="candy">
              <Link href="/docs/components">Explore components</Link>
            </Button>
          </div>
        </div>

        {ember ? <HeroComponentArchive /> : <HeroStage />}
      </div>
    </section>
  );
}
