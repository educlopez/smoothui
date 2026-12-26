"use client";

import { cn } from "@repo/smoothui-utils";
import { ArrowUpRight, ChevronLeft, ChevronRight, Files } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface CiteSource {
  excerpt: string;
  highlight?: string;
  href: string;
  publisher: string;
  title: string;
}
export interface CiteSection {
  sources?: readonly CiteSource[];
  text: ReactNode;
}
export interface CiteDeckProps {
  className?: string;
  sections: readonly CiteSection[];
}

export default function CiteDeck({ sections, className }: CiteDeckProps) {
  const [active, setActive] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [anchor, setAnchor] = useState(0);
  const [under, setUnder] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  const reduced = useReducedMotion();
  const all = sections.flatMap((section) => section.sources ?? []);
  const sectionSources =
    active === null ? [] : (sections[active]?.sources ?? []);
  const sources = active === -1 ? all : sectionSources;
  const current = sources[page];
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.21, ease: EASE_OUT };

  const clearTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
    }
  };
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node && root.current?.contains(event.target))
      ) {
        setActive(null);
        setPinned(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
      }
    };
  }, []);
  useEffect(() => {
    if (active === null) {
      return;
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActive(null);
        setPinned(false);
        origin.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [active]);
  const show = (
    event:
      | React.MouseEvent<HTMLButtonElement>
      | React.PointerEvent<HTMLButtonElement>,
    i: number,
    pin: boolean,
  ) => {
    clearTimer();
    if (pinned && !pin) {
      return;
    }
    if (pinned && pin && i === active) {
      setActive(null);
      setPinned(false);
      return;
    }
    const bounds = root.current?.getBoundingClientRect();
    const button = event.currentTarget.getBoundingClientRect();
    origin.current = event.currentTarget;
    setUnder(button.top < 166);
    if (bounds) {
      setAnchor((button.top + button.bottom) / 2 - bounds.top);
    }
    if (i !== active) {
      setPage(0);
    }
    setActive(i);
    setPinned(pin);
  };
  const maybeClose = () => {
    if (!pinned) {
      clearTimer();
      closeTimer.current = setTimeout(() => setActive(null), 165);
    }
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Delegate ArrowDown for entering the open sources from the original trigger.
    <div
      className={cn("relative w-full max-w-[33rem] px-4", className)}
      ref={root}
      onKeyDown={(event) => {
        if (
          pinned &&
          event.key === "ArrowDown" &&
          event.target === origin.current
        ) {
          event.preventDefault();
          root.current
            ?.querySelector<HTMLAnchorElement>("[data-cite-link]")
            ?.focus();
        }
      }}
    >
      <p className="text-[0.94rem] text-foreground leading-relaxed">
        {sections.map((section, i) => {
          const first = section.sources?.[0];
          const extra = section.sources?.length
            ? section.sources.length - 1
            : 0;
          return (
            <span key={first?.href ?? String(i)}>
              {section.text}{" "}
              {first ? (
                <button
                  aria-controls={active === i ? id : undefined}
                  aria-expanded={active === i}
                  className="focus-ring relative mx-0.5 inline-flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 align-middle font-medium text-foreground text-xs outline-none pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-(--sui-control) pointer-coarse:after:-translate-y-1/2 hover:bg-primary"
                  data-cite-chip={i}
                  onClick={(event) => show(event, i, true)}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") {
                      show(event, i, false);
                    }
                  }}
                  onPointerLeave={maybeClose}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-4 place-items-center rounded-sm bg-foreground font-mono text-[0.58rem] text-background"
                  >
                    {first.publisher[0]}
                  </span>
                  {first.publisher}
                  {extra > 0 ? (
                    <span aria-hidden="true" className="text-muted-foreground">
                      +{extra}
                    </span>
                  ) : null}
                  <span className="sr-only">
                    {`: ${first.title}`}
                    {extra > 0 &&
                      `, and ${extra} more ${extra === 1 ? "source" : "sources"}`}
                  </span>
                </button>
              ) : null}{" "}
            </span>
          );
        })}
      </p>
      {all.length > 0 && (
        <button
          aria-controls={active === -1 ? id : undefined}
          aria-expanded={active === -1}
          className="focus-ring mt-4 flex min-h-10 items-center gap-2 rounded-lg px-1 text-muted-foreground text-xs outline-none hover:text-foreground"
          onClick={(event) => show(event, -1, true)}
          type="button"
        >
          <Files aria-hidden="true" className="size-4" /> {all.length}{" "}
          {all.length === 1 ? "source" : "sources"}{" "}
          <ChevronRight aria-hidden="true" className="size-3" />
        </button>
      )}
      <AnimatePresence>
        {current ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-[20rem]"
            exit={{ opacity: 0, y: reduced ? 0 : 4 }}
            id={id}
            initial={{ opacity: 0, y: reduced ? 0 : 4 }}
            key="cite"
            style={{ top: anchor }}
            transition={transition}
          >
            <div
              className={cn(
                "overlay-surface pointer-events-auto rounded-(--sui-panel-radius) border border-border bg-popover p-3 text-popover-foreground",
                under ? "translate-y-4" : "-translate-y-[calc(100%+0.9rem)]",
              )}
              onPointerEnter={clearTimer}
              onPointerLeave={maybeClose}
            >
              <div className="text-muted-foreground text-xs">
                {current.publisher}
              </div>
              <div className="mt-1 font-semibold text-sm">{current.title}</div>
              <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                {current.excerpt}
                {current.highlight ? (
                  <>
                    {" "}
                    <mark className="rounded-sm bg-primary px-0.5 text-primary-foreground">
                      {current.highlight}
                    </mark>
                  </>
                ) : null}
              </p>
              <a
                className="focus-ring mt-2 flex pointer-coarse:min-h-(--sui-control) min-w-0 items-center gap-1 rounded-md bg-muted px-2 py-1 font-mono text-[0.65rem] outline-none"
                data-cite-link=""
                href={current.href}
                rel="noopener"
                target="_blank"
              >
                <span className="truncate">
                  {current.href.startsWith("https://")
                    ? current.href.slice(8)
                    : current.href}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="ml-auto size-3 shrink-0"
                />
              </a>
              {sources.length > 1 ? (
                <div className="mt-1 flex items-center gap-1 text-xs tabular-nums">
                  <button
                    aria-label="Previous source"
                    className="focus-ring grid pointer-coarse:size-(--sui-control) size-9 place-items-center rounded-md outline-none disabled:opacity-40"
                    disabled={page === 0}
                    onClick={() => setPage(page - 1)}
                    type="button"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                  </button>
                  <span aria-atomic="true" aria-live="polite">
                    <span aria-hidden="true">
                      {page + 1}/{sources.length}
                    </span>
                    <span className="sr-only">
                      {`Source ${page + 1} of ${sources.length}: ${current.publisher}, ${current.title}`}
                    </span>
                  </span>
                  <button
                    aria-label="Next source"
                    className="focus-ring grid pointer-coarse:size-(--sui-control) size-9 place-items-center rounded-md outline-none disabled:opacity-40"
                    disabled={page === sources.length - 1}
                    onClick={() => setPage(page + 1)}
                    type="button"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </button>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
