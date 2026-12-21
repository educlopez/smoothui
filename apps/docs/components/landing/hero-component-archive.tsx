"use client";

import { HERO_DARK_ART, HERO_FEATURED } from "@docs/lib/hero-featured";
import FoldTunnel from "@repo/smoothui/components/fold-tunnel";
import Image from "next/image";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

function archiveFor(dark = false) {
  return HERO_FEATURED.map(([slug, label, motion]) => ({
    href: `/docs/components/${slug}`,
    label,
    motion,
    src: `/hero/fold-tunnel/${slug}${dark && HERO_DARK_ART.has(slug) ? "-dark" : ""}.webp`,
  }));
}

const lightItems = archiveFor();
const darkItems = archiveFor(true);
const subscribe = () => () => undefined;
const onClient = () => true;
const onServer = () => false;

export function HeroComponentArchive() {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, onClient, onServer);
  const items = mounted && resolvedTheme === "dark" ? darkItems : lightItems;

  return (
    <FoldTunnel
      centerHeight={1.44}
      className="relative z-10 mt-4 h-[15rem] sm:h-[20rem] lg:mt-2 lg:h-[23rem]"
      fold={0.76}
      fringe={0}
      haze={0}
      items={items}
      label="Featured components"
      loadingPreview={
        <Image
          alt=""
          className="h-[4.3rem] w-[3.55rem] sm:h-[6.2rem] sm:w-[4.3rem] lg:h-[7.1rem] lg:w-[5rem]"
          height={128}
          loading="eager"
          src={lightItems[0].src}
          unoptimized
          width={128}
        />
      }
      prism={0.84}
      spacing={1.34}
      stretch={0}
    />
  );
}
