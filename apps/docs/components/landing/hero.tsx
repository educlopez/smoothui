"use client";

import { AgentLinks } from "@docs/components/landing/agent-links";
import { CoffeePairings } from "@docs/components/landing/coffee-pairings";
import { HeroDither } from "@docs/components/landing/hero-dither";
import { HeroStage } from "@docs/components/landing/hero-stage";
import { Button } from "@docs/components/smoothbutton";
import { useUiSound } from "@docs/components/sound-provider";
import { UI_COUNT } from "@docs/lib/generated/counts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";

const BACKGROUND_SRC = "/hero/pink-dunes.jpg";

preload(BACKGROUND_SRC, { as: "image", fetchPriority: "high" });

export function Hero() {
  const playClick = useUiSound("/sounds/button.wav", 0.4);
  const bandRef = useRef<HTMLDivElement>(null);
  const [band, setBand] = useState({ height: 0, width: 0 });
  const [showPhoto, setShowPhoto] = useState(false);

  useEffect(() => {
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
  }, []);

  return (
    <section className="relative overflow-hidden bg-background">
      <div
        aria-hidden
        className="landing-accent-art mask-t-from-35% mask-t-to-65% mask-b-from-55% mask-b-to-75% dark:mask-t-to-55% pointer-events-none absolute inset-0 opacity-45 dark:opacity-55"
        ref={bandRef}
      >
        {showPhoto ? (
          <img
            alt=""
            className="size-full object-cover object-bottom"
            height={1024}
            src={BACKGROUND_SRC}
            width={1024}
          />
        ) : null}
        {band.width > 1 ? (
          <HeroDither
            height={band.height}
            onFallback={() => setShowPhoto(true)}
            src={BACKGROUND_SRC}
            width={band.width}
          />
        ) : null}
      </div>

      <div className="pt-20 pb-10 md:pt-28 md:pb-20 lg:pt-36">
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
          <h1 className="text-balance font-allo-display font-semibold text-4xl text-foreground leading-[1.05] tracking-tight sm:text-[3.25rem]">
            React components.
            <span className="mt-1 block">Made to move.</span>
          </h1>

          <p className="mt-5 max-w-xl text-balance text-base text-muted-foreground leading-relaxed">
            {UI_COUNT} animated primitives and components for React — copy the
            code and make it yours.
          </p>

          <AgentLinks />

          <Button
            asChild
            className="mt-4"
            onClick={() => playClick()}
            size="lg"
            variant="candy"
          >
            <Link href="/docs/components">Explore components</Link>
          </Button>

          <CoffeePairings />
        </div>

        <HeroStage />
      </div>
    </section>
  );
}
