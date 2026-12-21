"use client";

import FloatingNavbar, {
  type FloatingNavbarItem,
} from "@repo/smoothui/components/floating-navbar";
import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

export const fullCanvas = true;

const PLACES = [
  { id: "goldenHeadland", label: "Cove", photo: GALLERY_ART.goldenHeadland },
  {
    id: "sandstoneWindow",
    label: "Canyon",
    photo: GALLERY_ART.sandstoneWindow,
  },
  { id: "sapphireLake", label: "Alpine", photo: GALLERY_ART.sapphireLake },
  { id: "inkTide", label: "Coast", photo: GALLERY_ART.inkTide },
] as const;
const LINKS: FloatingNavbarItem[] = PLACES.map(({ id, label }) => ({
  id,
  label,
}));

export default function FloatingNavbarDemo() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const destination = useRef<number | null>(null);
  const reduce = useReducedMotion();
  const clearDestination = useCallback(() => {
    destination.current = null;
  }, []);
  useEffect(() => {
    const scroller = scrollRef.current;
    scroller?.addEventListener("scrollend", clearDestination);
    return () => scroller?.removeEventListener("scrollend", clearDestination);
  }, [clearDestination]);

  const [activeId, setActiveId] = useState<string>(PLACES[0].id);

  return (
    <div className="relative mx-auto h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 w-full in-[#poster-root]:max-w-xl overflow-hidden">
      <FloatingNavbar
        activeId={activeId}
        containerRef={scrollRef}
        items={LINKS}
        onActiveChange={(id) => {
          const scroll = scrollRef.current;
          const target = scroll?.querySelector<HTMLElement>(
            `[data-location="${id}"]`,
          );
          if (
            scroll &&
            target &&
            Math.abs(scroll.scrollTop - target.offsetTop) > 1
          ) {
            const behavior = reduce ? "instant" : "smooth";
            destination.current = target.offsetTop;
            scroll.scrollTo({ behavior, top: target.offsetTop });
          }
          setActiveId(id);
        }}
      />
      <section
        aria-label="Landscape collection"
        className="focus-ring relative h-full overflow-y-auto overscroll-contain outline-none focus-visible:ring-inset"
        onScroll={(event) => {
          const scroller = event.currentTarget;
          if (destination.current !== null) {
            if (Math.abs(scroller.scrollTop - destination.current) > 1) {
              return;
            }
            clearDestination();
          }
          const offset = scroller.scrollTop + scroller.clientHeight / 2;
          const sections = Array.from(
            scroller.querySelectorAll<HTMLElement>("[data-location]"),
          );
          const visible = sections.find(
            (section) => section.offsetTop + section.offsetHeight > offset,
          );
          if (visible?.dataset.location) {
            setActiveId(visible.dataset.location);
          }
        }}
        onTouchStart={clearDestination}
        onWheel={clearDestination}
        ref={scrollRef}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the gallery needs a keyboard scroll target
        tabIndex={0}
      >
        {PLACES.map(({ id, label, photo }) => (
          <figure
            className="relative h-full min-h-56 w-full"
            data-location={id}
            key={id}
          >
            <Image
              {...photo}
              className="object-cover"
              fill
              loading={id === PLACES[0].id ? "eager" : "lazy"}
              sizes="100vw"
            />
            <figcaption className="absolute bottom-4 left-4 rounded-full bg-card px-3 py-1 font-medium text-foreground text-sm">
              {label}
            </figcaption>
          </figure>
        ))}
      </section>
    </div>
  );
}
