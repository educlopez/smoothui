"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { getAllPeople, getAvatarUrl, type Person } from "@smoothui/data";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

const AUTOPLAY_INTERVAL = 5000;
const AVATAR_SIZE = 80;

interface TeamCarouselProps {
  description?: string;
  members?: Person[];
  subtitle?: string;
  title?: string;
}

export function TeamCarousel({
  title = "Tech Pioneers",
  subtitle = "building the future",
  description = "We bring together brilliant developers, engineers, and tech innovators to create groundbreaking digital solutions.",
  members = getAllPeople(),
}: TeamCarouselProps) {
  const shouldReduceMotion = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const updateEdges = useCallback(() => {
    const row = track.current;
    if (!row) {
      return;
    }
    const offset = Math.abs(row.scrollLeft);
    setAtStart(offset < 1);
    setAtEnd(
      members.length < 2 || offset + row.clientWidth >= row.scrollWidth - 1,
    );
  }, [members.length]);

  useEffect(() => {
    const row = track.current;
    if (!row) {
      return;
    }
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(row);
    return () => observer.disconnect();
  }, [updateEdges]);

  const advance = useCallback(
    (direction: number) => {
      const row = track.current;
      const card = row?.firstElementChild;
      if (!(row && card)) {
        return;
      }
      const step = card.getBoundingClientRect().width;
      const sign = getComputedStyle(row).direction === "rtl" ? -1 : 1;
      row.scrollBy({
        behavior: shouldReduceMotion ? "instant" : "smooth",
        left: direction * sign * step,
      });
    },
    [shouldReduceMotion],
  );

  useEffect(() => {
    if (!isAutoPlaying || shouldReduceMotion || (atStart && atEnd)) {
      return;
    }
    const interval = setInterval(() => {
      if (atEnd) {
        track.current?.scrollTo({ behavior: "smooth", left: 0 });
      } else {
        advance(1);
      }
    }, AUTOPLAY_INTERVAL);
    return () => clearInterval(interval);
  }, [advance, atEnd, atStart, isAutoPlaying, shouldReduceMotion]);

  const stopAutoplay = () => setIsAutoPlaying(false);

  return (
    <section className="overflow-hidden py-32">
      <div className="mx-auto max-w-5xl px-8 lg:px-0">
        <div>
          <h2 className="font-medium text-5xl md:text-6xl">
            {title} <br />
            <span className="text-foreground/50">{subtitle}</span>
          </h2>
          <p className="mt-6 max-w-md text-foreground/70">{description}</p>
        </div>

        <div
          className="relative"
          onFocusCapture={stopAutoplay}
          onPointerDownCapture={stopAutoplay}
          onWheelCapture={stopAutoplay}
        >
          {/* Navigation Buttons */}
          <div className="mt-4 flex items-center justify-end gap-4">
            <SmoothButton
              aria-label="Previous slide"
              disabled={atStart}
              onClick={() => advance(-1)}
              shape="pill"
              size="icon-lg"
              type="button"
              variant="outline"
            >
              <svg
                aria-hidden="true"
                className="lucide lucide-arrow-left"
                fill="none"
                height="24"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </SmoothButton>
            <SmoothButton
              aria-label="Next slide"
              disabled={atEnd}
              onClick={() => advance(1)}
              shape="pill"
              size="icon-lg"
              type="button"
              variant="outline"
            >
              <svg
                aria-hidden="true"
                className="lucide lucide-arrow-right"
                fill="none"
                height="24"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </SmoothButton>
          </div>

          {/* Carousel Content */}
          <div
            className="mt-16 -ml-4 flex select-none snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
            data-slot="carousel-content"
            onScroll={updateEdges}
            ref={track}
          >
            {members.map((member) => (
              <div
                className="min-w-0 shrink-0 basis-full snap-start pl-4 sm:basis-1/2 lg:basis-1/3"
                data-slot="carousel-item"
                key={member.name}
              >
                <div className="h-full rounded-2xl border border-border bg-background p-7 text-center">
                  <img
                    alt={member.name}
                    className="mx-auto size-20 rounded-full border border-border object-cover"
                    draggable={false}
                    height={AVATAR_SIZE}
                    src={getAvatarUrl(member.avatar, AVATAR_SIZE)}
                    width={AVATAR_SIZE}
                  />
                  <div className="mt-6 flex flex-col justify-center">
                    <p className="font-medium text-foreground text-lg">
                      {member.name}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {member.role}
                    </p>
                  </div>
                  <div
                    className="my-6 shrink-0 bg-border bg-linear-to-r from-background via-border to-background data-[orientation=horizontal]:h-px data-[orientation=vertical]:h-full data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px"
                    data-orientation="horizontal"
                    data-slot="separator-root"
                    role="none"
                  />
                  <p className="text-muted-foreground text-sm">
                    {member.experience}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default TeamCarousel;
