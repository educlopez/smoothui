"use client";

import ScrollProgress, {
  type ScrollProgressVariant,
} from "@repo/smoothui/components/scroll-progress";
import Image from "next/image";
import { useRef, useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART } from "./shared/gallery-art";

const SECTIONS = [
  {
    body: "A transition is a sentence about cause and effect. The panel did not appear out of nowhere — it came from the button you pressed, and the animation is the only chance the interface gets to say so. Remove it and the user has to infer the relationship; stretch it past 300ms and they start waiting for permission to continue.",
    heading: "Motion is an explanation",
    id: "explanation",
  },
  {
    body: "Duration is not a taste question, it is a frequency question. Something you touch fifty times an hour — a checkbox, a tab, a keystroke — should not animate at all, because speed is the feature. Something you see once a session can afford to tell a story. Everything between those poles lives in the 150 to 300 millisecond band.",
    heading: "Frequency sets the budget",
    id: "frequency",
  },
  {
    body: "Ease-out for anything entering: it arrives fast and settles, the way a real object with mass does. Ease-in-out for anything already on screen that moves to a new place. Ease-in for anything leaving, and almost nothing else, because it starts slowly and slow starts read as lag.",
    heading: "Curves carry weight",
    id: "curves",
  },
  {
    body: "Exits should run at roughly three quarters of their entrance. Nobody is studying the element on the way out — they have already decided, and the animation is now the only thing standing between the decision and the result. Symmetric durations feel polite on paper and sluggish in the hand.",
    heading: "Leave faster than you arrive",
    id: "exits",
  },
  {
    body: "Every animation needs a version that does not animate. Gate it on prefers-reduced-motion, drop the duration to zero rather than swapping in a shorter one, and check that the final state is still legible on its own. If the interface only makes sense while it is moving, the motion is doing work the layout should have done.",
    heading: "The version with no motion",
    id: "reduced",
  },
] as const;

const variants = [
  { label: "Reading bar", value: "bar" },
  { label: "Ring", value: "ring" },
  { label: "Counter", value: "number" },
  { label: "Segments", value: "segments" },
] as const;

export const fullCanvas = true;

export default function ScrollProgressDemo() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [variant, setVariant] = useState<ScrollProgressVariant>("bar");

  return (
    <div className="relative in-[#poster-root]:mx-auto flex h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 min-h-80 w-full in-[#poster-root]:max-w-xl flex-col">
      <header className="flex min-h-16 shrink-0 items-center justify-between gap-4 border-border border-b px-4 sm:px-7">
        <div className="min-w-0">
          <h2 className="truncate font-medium text-foreground text-sm">
            The quiet craft of motion
          </h2>
          <p className="text-muted-foreground text-xs">
            Essay &middot; 6 min read
          </p>
        </div>
        {variant !== "bar" && (
          <ScrollProgress
            className="shrink-0"
            container={scrollRef}
            position="inline"
            segments={9}
            showLabel
            size={40}
            variant={variant}
          />
        )}
      </header>
      {variant === "bar" && (
        <ScrollProgress
          className="shrink-0"
          container={scrollRef}
          position="inline"
          thickness={3}
          variant="bar"
        />
      )}
      <section
        aria-label="Essay"
        className="focus-ring min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none focus-visible:ring-inset"
        ref={scrollRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard visitors must be able to scroll the article without a mouse
        tabIndex={0}
      >
        <article className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-5 sm:gap-8 sm:in-[#poster-root]:gap-6 sm:px-7">
          <Image
            alt={GALLERY_ART.goldenHeadland.alt}
            className="h-40 w-full rounded-xl object-cover sm:h-48 sm:in-[#poster-root]:h-44"
            height={240}
            loading="eager"
            src={GALLERY_ART.goldenHeadland.src}
            width={600}
          />
          {SECTIONS.map((section) => (
            <section className="flex flex-col gap-2" key={section.id}>
              <h3 className="font-semibold text-foreground text-lg tracking-tight md:text-xl">
                {section.heading}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed md:text-lg">
                {section.body}
              </p>
            </section>
          ))}
        </article>
      </section>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Indicator"
          onValueChange={(selectedValue) =>
            setVariant(
              variants.find(({ value }) => value === selectedValue)?.value ??
                "bar",
            )
          }
          options={variants}
          value={variant}
        />
      </DemoOptionsPanel>
    </div>
  );
}
