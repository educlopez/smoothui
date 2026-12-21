"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { KeyboardEvent, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SPRING_DEFAULT } from "../../lib/animation";
import { railOffset, railPose, wrapIndex } from "./rail";

export interface CoverflowCarouselItem {
  alt?: string;
  content?: ReactNode;
  id: string;
  image?: string;
}

export interface CoverflowCarouselProps {
  autoplay?: boolean;
  autoplayDelay?: number;
  className?: string;
  depth?: number;
  index?: number;
  inverted?: boolean;
  items: CoverflowCarouselItem[];
  loop?: boolean;
  onIndexChange?: (index: number) => void;
  rotation?: number;
  scaleStep?: number;
  spacing?: number;
}

const clampIndex = (index: number, total: number) =>
  Math.max(0, Math.min(index, total - 1));

const CoverflowCarousel = ({
  items,
  index: indexProp,
  onIndexChange,
  inverted = false,
  depth = 180,
  rotation = 45,
  spacing = 220,
  scaleStep = 0.15,
  loop = false,
  autoplay = false,
  autoplayDelay = 4000,
  className,
}: CoverflowCarouselProps) => {
  const reduce = useReducedMotion();
  const total = items.length;
  const [internalIndex, setInternalIndex] = useState(0);
  const controlled = indexProp !== undefined;
  const active = clampIndex(indexProp ?? internalIndex, total);
  const cursor = useMotionValue(active);
  const region = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const playback = useRef<ReturnType<typeof animate>>(undefined);
  const gesture = useRef<{ baseline: number; pixels: number }>(undefined);
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);

  const snap = useCallback(
    (index: number) => {
      playback.current?.stop();
      const from = cursor.get();
      const end = from + railOffset(index, from, total, loop);
      if (reduce) {
        cursor.jump(end);
      } else {
        playback.current = animate(cursor, end, SPRING_DEFAULT);
      }
    },
    [cursor, loop, reduce, total],
  );

  const goTo = useCallback(
    (index: number) => {
      if (total < 2) {
        return;
      }
      const next = loop ? wrapIndex(index, total) : clampIndex(index, total);
      if (!controlled) {
        setInternalIndex(next);
      }
      onIndexChange?.(next);
      if (controlled || next === active) {
        // Reset the held pose even when a controlled consumer rejects the change.
        snap(active);
      }
    },
    [active, controlled, loop, onIndexChange, snap, total],
  );

  useEffect(() => {
    if (!gesture.current) {
      snap(active);
    }
    return () => playback.current?.stop();
  }, [active, snap]);

  useEffect(() => {
    if (
      !(autoplay && total > 1) ||
      reduce ||
      hovered ||
      focused ||
      hidden ||
      held
    ) {
      return;
    }
    const timer = window.setTimeout(() => goTo(active + 1), autoplayDelay);
    return () => window.clearTimeout(timer);
  }, [
    active,
    autoplay,
    autoplayDelay,
    focused,
    goTo,
    held,
    hidden,
    hovered,
    reduce,
    total,
  ]);

  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);

  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && gesture.current) {
      gesture.current = undefined;
      setHeld(false);
      snap(active);
      return;
    }
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(active + (event.key === "ArrowRight" ? 1 : -1));
    }
  };

  if (!total) {
    return null;
  }
  const dragCursor = held ? "grabbing" : "grab";

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: the labelled carousel supports the APG arrow-key pattern alongside native navigation buttons.
    <section
      aria-label="Coverflow carousel"
      aria-roledescription="carousel"
      className={cn(
        "focus-ring relative w-full min-w-0 select-none rounded-2xl outline-none focus-visible:ring-inset",
        className,
      )}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
      onFocus={() => setFocused(true)}
      onKeyDown={keyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      ref={region}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the carousel region accepts arrow keys in addition to its native buttons.
      tabIndex={0}
    >
      <div className="@container overflow-hidden px-2">
        <motion.div
          className="perspective-[1200px] relative grid h-76 w-full touch-pan-y place-items-center [grid-template-areas:'print']"
          data-coverflow-drag=""
          onPanStart={() => {
            if (total < 2) {
              return;
            }
            playback.current?.stop();
            region.current?.focus({ preventScroll: true });
            gesture.current = {
              baseline: cursor.get(),
              pixels: Math.max(
                100,
                Math.min(280, (stage.current?.clientWidth ?? spacing) * 0.46),
              ),
            };
            setHeld(true);
          }}
          onPan={(_, info) => {
            const drag = gesture.current;
            if (!(drag && !reduce)) {
              return;
            }
            const relative = Math.max(
              -1.16,
              Math.min(1.16, -info.offset.x / drag.pixels),
            );
            const candidate = drag.baseline + relative;
            const edge = clampIndex(candidate, total);
            cursor.set(loop ? candidate : edge + (candidate - edge) * 0.2);
          }}
          onPanEnd={(event, info) => {
            const drag = gesture.current;
            if (!drag) {
              return;
            }
            gesture.current = undefined;
            setHeld(false);
            if (event.type === "pointercancel") {
              snap(active);
              return;
            }
            const intention = info.offset.x + 0.13 * info.velocity.x;
            if (Math.abs(intention) < drag.pixels * 0.31) {
              snap(active);
            } else {
              goTo(active - Math.sign(intention));
            }
          }}
          ref={stage}
          style={{ cursor: total > 1 ? dragCursor : undefined }}
        >
          {items.map((item, index) => (
            <Slide
              active={active === index}
              cursor={cursor}
              depth={depth}
              index={index}
              item={item}
              key={item.id}
              loop={loop}
              rotation={inverted ? -rotation : rotation}
              scaleStep={scaleStep}
              spacing={spacing}
              total={total}
            />
          ))}
        </motion.div>
      </div>
      {total > 1 && (
        <div className="flex items-center justify-center gap-2">
          <SmoothButton
            aria-label="Previous slide"
            disabled={!loop && active === 0}
            onClick={() => goTo(active - 1)}
            shape="pill"
            size="sm"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" size={16} />
          </SmoothButton>
          <span
            aria-live={autoplay && !(focused || hovered) ? "off" : "polite"}
            className="min-w-16 px-1 text-center text-muted-foreground text-xs tabular-nums"
          >
            {active + 1} / {total}
          </span>
          <SmoothButton
            aria-label="Next slide"
            disabled={!loop && active === total - 1}
            onClick={() => goTo(active + 1)}
            shape="pill"
            size="sm"
            variant="outline"
          >
            <ChevronRight aria-hidden="true" size={16} />
          </SmoothButton>
        </div>
      )}
    </section>
  );
};

function Slide({
  active,
  cursor,
  depth,
  index,
  item,
  loop,
  rotation,
  scaleStep,
  spacing,
  total,
}: {
  active: boolean;
  cursor: MotionValue<number>;
  depth: number;
  index: number;
  item: CoverflowCarouselItem;
  loop: boolean;
  rotation: number;
  scaleStep: number;
  spacing: number;
  total: number;
}) {
  const pose = useTransform(cursor, (value) =>
    railPose(
      railOffset(index, value, total, loop),
      spacing,
      depth,
      rotation,
      scaleStep,
    ),
  );
  const transform = useTransform(
    pose,
    ({ angle, scale, x, z }) =>
      `translate3d(clamp(${-Math.abs(x)}px, ${x / 8.5}cqw, ${Math.abs(x)}px),0,${z}px) rotateY(${angle}deg) scale(${scale})`,
  );
  const opacity = useTransform(pose, (value) => value.opacity);
  const zIndex = useTransform(pose, (value) => Math.round(2000 + value.z));
  return (
    <motion.div
      className={cn(
        "motion-reduce:transform-none! relative aspect-[1.4] w-[min(70cqw,21rem)] overflow-hidden rounded-xl border border-border bg-card [grid-area:print]",
        item.image && "pointer-events-none",
        active
          ? "shadow-lg motion-reduce:opacity-100!"
          : "shadow-sm motion-reduce:opacity-0!",
      )}
      data-coverflow-slide={item.id}
      data-slide-active={active ? "" : undefined}
      inert={!active}
      style={{ opacity, transform, zIndex }}
    >
      {item.image ? (
        <img
          alt={item.alt ?? ""}
          className="size-full object-cover"
          draggable={false}
          src={item.image}
        />
      ) : (
        <div className="grid size-full place-items-center p-4 text-sm">
          {item.content}
        </div>
      )}
    </motion.div>
  );
}

export default CoverflowCarousel;
