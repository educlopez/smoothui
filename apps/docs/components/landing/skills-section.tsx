"use client";

import { UiCraftCanvas } from "@docs/components/landing/ui-craft-canvas";
import { UiCraftInstallSelector } from "@docs/components/landing/ui-craft-install-selector";
import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRightFill24 } from "nucleo-core-fill-24";

export function SkillsSection() {
  return (
    <section
      className="relative bg-background px-8 py-16 md:py-24"
      id="ui-craft"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10">
        <div className="grid min-w-0 content-center gap-6" data-uicraft-copy>
          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2.5">
              <Image
                alt=""
                className="size-8 rounded-lg"
                height={32}
                src="/icon-ui-craft.png"
                width={32}
              />
              <span className="font-semibold text-sm">UI Craft</span>
            </div>
            <h2 className="max-w-xl text-pretty font-allo-display font-medium text-4xl leading-[1.04] tracking-[-0.045em] sm:text-5xl">
              Same brief. Better design decisions.
            </h2>
            <p className="mt-4 max-w-md text-pretty text-muted-foreground leading-relaxed">
              See what changes when the same agent works with UI Craft: type,
              hierarchy, color and layout.
            </p>
          </div>
          <div className="w-full min-w-0">
            <UiCraftInstallSelector className="w-full min-w-0 items-start" />
            <Link
              className="focus-ring mt-2 inline-flex min-h-10 items-center gap-2 rounded-md font-medium text-foreground text-sm outline-none hover:underline"
              href="https://ui-craft.smoothui.dev"
              rel="noopener noreferrer"
              target="_blank"
            >
              Explore UI Craft
              <IconArrowUpRightFill24 aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
        <UiCraftCanvas />
      </div>
    </section>
  );
}
