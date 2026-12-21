"use client";

import { cn } from "@repo/smoothui-utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useHydrationSafeReducedMotion } from "../../../lib/hydration-motion";

export interface Testimonial {
  handle: string;
  id: string;
  name: string;
  quote: string;
  tweetUrl: string;
}

const HANDLE_PREFIX = /^@/;
const username = (handle: string) => handle.replace(HANDLE_PREFIX, "");
const avatarUrl = (handle: string) =>
  `https://unavatar.io/x/${username(handle)}`;

const Avatar = ({ data, size }: { data: Testimonial; size: number }) => (
  <img
    alt={data.name}
    className="shrink-0 rounded-full object-cover"
    draggable={false}
    height={size}
    src={avatarUrl(data.handle)}
    width={size}
  />
);

export interface TestimonialSlot {
  activePage: number;
  data: Testimonial;
}

// Layout morph between pages: within the 0.4s / bounce 0.1 caps.
const morphSpring = { bounce: 0.1, duration: 0.35, type: "spring" as const };
const fadeTween = { duration: 0.25, ease: [0.23, 1, 0.32, 1] as const };

const PlainCard = ({
  data,
  compact,
}: {
  data: Testimonial;
  compact?: boolean;
}) => (
  <a
    className="flex h-full flex-col justify-between rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:bg-muted/50"
    href={data.tweetUrl}
    rel="noopener noreferrer"
    target="_blank"
  >
    <p
      className={cn(
        "text-balance text-foreground/90 text-sm leading-relaxed",
        compact && "line-clamp-4",
      )}
    >
      {data.quote}
    </p>
    <div className="mt-3 flex items-center gap-2">
      <Avatar data={data} size={28} />
      <div className="leading-tight">
        <div className="font-medium text-foreground text-xs">{data.name}</div>
        <div className="text-[11px] text-muted-foreground">{data.handle}</div>
      </div>
    </div>
  </a>
);

const FeatureCard = ({ data, image }: { data: Testimonial; image: string }) => (
  <a
    className="relative flex h-full flex-col justify-end overflow-hidden rounded-2xl p-6 text-on-brand transition-[filter] hover:brightness-105"
    href={data.tweetUrl}
    rel="noopener noreferrer"
    target="_blank"
  >
    <img
      alt=""
      aria-hidden
      className="absolute inset-0 size-full scale-110 object-cover blur-2xl saturate-[3]"
      data-landing-background="testimonials"
      draggable={false}
      src={image}
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-15 [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:18px_18px]"
    />
    {/* legibility scrim over the blurred landscape */}
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/5" />
    <p className="relative text-balance font-medium text-base leading-snug drop-shadow-sm">
      {data.quote}
    </p>
    <div className="relative mt-5 flex items-center gap-2.5">
      <Avatar data={data} size={32} />
      <div className="leading-tight">
        <div className="font-medium text-sm">{data.name}</div>
        <div className="text-sm opacity-80">{data.handle}</div>
      </div>
    </div>
  </a>
);

const SideTile = ({
  slot,
  page,
  reduce,
  align,
}: {
  slot: TestimonialSlot | null;
  page: number;
  reduce: boolean | null;
  align: "start" | "end";
}) => {
  const active = slot?.activePage === page;
  return (
    <motion.div
      className={cn(
        "relative min-h-0 overflow-hidden rounded-2xl",
        active
          ? "w-full flex-[1.7]"
          : cn(
              "aspect-square flex-1",
              align === "end" ? "self-end" : "self-start",
            ),
      )}
      layout
      transition={reduce ? { duration: 0 } : morphSpring}
    >
      <AnimatePresence initial={false}>
        {active && slot ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute inset-0"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="card"
            transition={reduce ? { duration: 0 } : fadeTween}
          >
            <PlainCard compact data={slot.data} />
          </motion.div>
        ) : (
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute inset-0 rounded-2xl bg-smooth-200/60"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="square"
            transition={reduce ? { duration: 0 } : fadeTween}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export interface Testimonials4Props {
  description?: string;
  pages: readonly { data: Testimonial; image: string }[];
  sideSlots?: readonly (TestimonialSlot | null)[];
  title?: string;
}

export default function Testimonials4({
  description,
  pages,
  sideSlots = [],
  title = "What the community says",
}: Testimonials4Props) {
  const [page, setPage] = useState(0);
  const shouldReduceMotion = useHydrationSafeReducedMotion();

  const pageCount = pages.length;
  const activePage = Math.min(page, pageCount - 1);
  const center = pages[activePage];
  if (!center) {
    return null;
  }

  const goTo = (delta: number) =>
    setPage(
      (current) =>
        (Math.min(current, pageCount - 1) + delta + pageCount) % pageCount,
    );

  const [lt = null, lb = null, rt = null, rb = null] = sideSlots;
  const mobileSlots = sideSlots.filter(
    (slot): slot is TestimonialSlot => slot?.activePage === activePage,
  );

  const arrowClass =
    "focus-ring state-transition flex size-10 items-center justify-center rounded-full border border-border bg-background text-foreground outline-none hover:bg-muted/50";

  const renderCenter = (
    <div className="relative size-full">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          animate={{ opacity: 1 }}
          className="absolute inset-0"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          key={activePage}
          transition={shouldReduceMotion ? { duration: 0 } : fadeTween}
        >
          <FeatureCard data={center.data} image={center.image} />
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <section className="relative w-full bg-background px-8 py-24">
      <div className="mx-auto w-full max-w-[var(--landing-content-limit,80rem)]">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-border border-b pb-5">
          <div className="max-w-3xl">
            <h2 className="text-balance font-medium text-3xl leading-tight tracking-tight md:text-4xl">
              {title}
            </h2>
            {description ? (
              <p className="mt-3 text-pretty text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="me-1 font-mono text-muted-foreground text-xs tabular-nums"
              role="status"
            >
              {activePage + 1} / {pageCount}
            </span>
            <button
              aria-label="Previous testimonials"
              className={arrowClass}
              disabled={pageCount < 2}
              onClick={() => goTo(-1)}
              type="button"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              aria-label="Next testimonials"
              className={arrowClass}
              disabled={pageCount < 2}
              onClick={() => goTo(1)}
              type="button"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        {/* Desktop: morphing card / square columns around a crossfading center */}
        <div className="hidden items-stretch justify-center gap-3 min-[860px]:flex">
          <div className="flex w-[210px] flex-col gap-3">
            <SideTile
              page={activePage}
              align="end"
              reduce={shouldReduceMotion}
              slot={lt}
            />
            <SideTile
              page={activePage}
              align="end"
              reduce={shouldReduceMotion}
              slot={lb}
            />
          </div>
          <div className="h-80 w-[360px] shrink-0">{renderCenter}</div>
          <div className="flex w-[210px] flex-col gap-3">
            <SideTile
              page={activePage}
              align="start"
              reduce={shouldReduceMotion}
              slot={rt}
            />
            <SideTile
              page={activePage}
              align="start"
              reduce={shouldReduceMotion}
              slot={rb}
            />
          </div>
        </div>

        {/* Mobile: simple stacked fade of the active page's cards */}
        <div className="min-[860px]:hidden">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              animate={{ opacity: 1 }}
              className="flex flex-col gap-4"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key={activePage}
              transition={shouldReduceMotion ? { duration: 0 } : fadeTween}
            >
              <div className="h-72">
                <FeatureCard data={center.data} image={center.image} />
              </div>
              {mobileSlots.map((slot) => (
                <PlainCard data={slot.data} key={slot.data.id} />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
