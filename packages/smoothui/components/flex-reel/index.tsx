"use client";
import { cn } from "@repo/smoothui-utils";
import gsap from "gsap";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import { DURATION } from "../../lib/animation";

export type FlexReelProps = ComponentPropsWithRef<"div"> & {
  images: readonly { src: string; alt: string }[];
  onSelection?: (index: number) => void;
};
const wrap = (n: number, count: number) => ((n % count) + count) % count;
const FLAT = 0.32;
// The whole strip shares one projection. The same horizontal coordinate
// always maps to the same height, even at the seam between two posters.
export function ribbonHeight(x: number, width: number, height: number) {
  const edge = Math.min(1, Math.abs((x / Math.max(1, width)) * 2 - 1));
  const bend = Math.max(0, (edge - FLAT) / (1 - FLAT));
  return height * (0.46 + 0.51 * bend ** 2.45);
}

// Inverse projection: the flat center is unchanged, and the same vanishing
// point compresses the texture and the geometry of every card at either edge.
export function ribbonSourceX(x: number, width: number) {
  const half = width / 2;
  const normalized = (x - half) / Math.max(1, half);
  const side = Math.abs(normalized);
  const bend = Math.max(0, (side - FLAT) / (1 - FLAT));
  return x + Math.sign(normalized) * half * 0.19 * bend ** 2.7;
}

function ribbonDisplayX(source: number, width: number) {
  if (source <= ribbonSourceX(0, width)) {
    return 0;
  }
  if (source >= ribbonSourceX(width, width)) {
    return width;
  }
  let low = 0;
  let high = width;
  for (let i = 0; i < 16; i++) {
    const midpoint = (low + high) / 2;
    if (ribbonSourceX(midpoint, width) < source) {
      low = midpoint;
    } else {
      high = midpoint;
    }
  }
  return (low + high) / 2;
}

function paintRibbon(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  left: number,
  span: number,
  width: number,
  height: number,
) {
  const desiredRatio = span / (height * 0.46);
  const cropWidth = Math.min(
    image.naturalWidth,
    image.naturalHeight * desiredRatio,
  );
  const cropHeight = Math.min(
    image.naturalHeight,
    image.naturalWidth / desiredRatio,
  );
  const sourceX = (image.naturalWidth - cropWidth) / 2;
  const sourceY = (image.naturalHeight - cropHeight) / 2;
  const start = ribbonDisplayX(left, width);
  const stop = ribbonDisplayX(left + span, width);
  // Both projections are constant-scale in the center. Sample it in one
  // draw instead of submitting hundreds of identical slices to Safari.
  const flatStart = Math.ceil((width * (1 - FLAT)) / 2);
  const flatEnd = width - flatStart;
  for (let x = Math.floor(start); x < stop;) {
    const from = Math.max(x, start);
    x = x >= flatStart && x < flatEnd ? flatEnd : x + 1;
    const to = Math.min(x + 0.25, stop);
    if (to <= from) {
      continue;
    }
    const displayHeight = ribbonHeight((from + to) / 2, width, height);
    const sourceFrom = Math.max(left, ribbonSourceX(from, width));
    const sourceTo = Math.min(left + span, ribbonSourceX(to, width));
    if (sourceTo <= sourceFrom) {
      continue;
    }
    ctx.drawImage(
      image,
      sourceX + ((sourceFrom - left) / span) * cropWidth,
      sourceY,
      ((sourceTo - sourceFrom) / span) * cropWidth,
      cropHeight,
      from,
      (height - displayHeight) / 2,
      to - from,
      displayHeight,
    );
  }
}

export function edgeLens(position: number) {
  const flat = 0.55;
  const t = Math.max(0, (Math.min(1, Math.abs(position)) - flat) / (1 - flat));
  const amount = t * t;
  return {
    level: Math.round(4 * amount),
    scale: 1 + 0.2 * amount,
    turn: -Math.sign(position) * 32 * amount,
  };
}

export default function FlexReel({
  images,
  className,
  onSelection,
  ...props
}: FlexReelProps) {
  const n = images.length,
    mid = Math.floor(n / 2);
  const total = n < 2 ? n : Math.ceil(5 / n) * n;
  const [selected, setSelected] = useState(mid);
  const active = n ? wrap(selected, n) : 0;
  const reduced = useReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    moved: false,
    pointer: -1,
    position: mid,
    stamp: 0,
    start: 0,
    step: 1,
    target: mid,
    velocity: 0,
    x: 0,
  });
  const moved = state.current;
  const repaint = useRef<() => void>(() => undefined);
  const wheel = useRef(0);
  useEffect(() => {
    const root = strip.current;
    if (!(root && n)) {
      return;
    }
    const cards = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button"),
    );
    const imagesOnStrip = cards.map((card) => card.querySelector("img"));
    const surface = canvas.current;
    const context = reduced ? null : surface?.getContext("2d");
    let width = 0;
    let height = 0;
    let ratio = 0;
    let pending: number | undefined;
    const cancelPaint = () => {
      if (pending !== undefined) {
        cancelAnimationFrame(pending);
        pending = undefined;
      }
    };
    const paint = () => {
      cancelPaint();
      if (!width) {
        return;
      }
      context?.clearRect(0, 0, width, height);
      let painted = false;
      for (const [i, card] of cards.entries()) {
        const units = wrap(i - moved.position + total / 2, total) - total / 2;
        const x = units * moved.step;
        const visible = Math.abs(x) < width * 0.6 + moved.step * 0.52;
        const left = width / 2 + x - moved.step / 2;
        const start = context ? ribbonDisplayX(left, width) : left;
        const end = context
          ? ribbonDisplayX(left + moved.step, width)
          : left + moved.step;
        const center = (start + end) / 2;
        const scaleX = Math.max(0.01, (end - start) / moved.step);
        const scaleY = context
          ? Math.max(
              ribbonHeight(start, width, height),
              ribbonHeight(end, width, height),
            ) / Math.max(1, card.offsetHeight)
          : 1;
        card.style.transform = `translate3d(calc(-50% + ${center - width / 2}px),-50%,0) scale(${scaleX},${scaleY})`;
        card.style.visibility = visible && end > start ? "visible" : "hidden";
        const image = imagesOnStrip[i];
        if (
          context &&
          height &&
          visible &&
          image?.complete &&
          image.naturalWidth
        ) {
          paintRibbon(context, image, left, moved.step, width, height);
          painted = true;
        }
      }
      root.toggleAttribute("data-ribbon-ready", painted);
    };
    // Load and pointer events can arrive faster than Safari can paint.
    const schedulePaint = () => {
      pending ??= requestAnimationFrame(paint);
    };
    const measure = () => {
      const nextWidth = root.clientWidth;
      const nextHeight = root.clientHeight;
      const step = cards[0].offsetWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (
        width === nextWidth &&
        height === nextHeight &&
        moved.step === step &&
        ratio === dpr
      ) {
        return;
      }
      width = nextWidth;
      height = nextHeight;
      moved.step = step;
      ratio = dpr;
      if (surface && context) {
        surface.width = width * dpr;
        surface.height = height * dpr;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      paint();
    };
    repaint.current = reduced ? paint : schedulePaint;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    function scroll(event: WheelEvent) {
      if (
        n < 2 ||
        Math.abs(event.deltaX) <= Math.abs(event.deltaY) ||
        event.ctrlKey
      ) {
        return;
      }
      event.preventDefault();
      gsap.killTweensOf(moved);
      moved.position += event.deltaX / moved.step;
      if (!reduced) {
        schedulePaint();
      }
      clearTimeout(wheel.current);
      wheel.current = window.setTimeout(
        () => settle.current(Math.round(moved.position)),
        110,
      );
    }
    root.addEventListener("wheel", scroll, { passive: false });
    root.addEventListener("load", schedulePaint, true);
    return () => {
      cancelPaint();
      clearTimeout(wheel.current);
      observer.disconnect();
      root.removeEventListener("wheel", scroll);
      gsap.killTweensOf(moved);
      root.removeEventListener("load", schedulePaint, true);
      root.removeAttribute("data-ribbon-ready");
    };
  }, [n, total, reduced, moved]);
  const settle = useRef<(i: number) => void>(() => undefined);
  function choose(next: number) {
    if (!n) {
      return;
    }
    clearTimeout(wheel.current);
    moved.target = next;
    setSelected(next);
    if (wrap(next, n) !== active) {
      onSelection?.(wrap(next, n));
    }
    if (reduced) {
      moved.position = next;
      repaint.current();
      return;
    }
    gsap.to(moved, {
      duration: DURATION.complex,
      ease: "power3.out",
      onUpdate: () => repaint.current(),
      overwrite: true,
      position: next,
    });
  }
  useEffect(() => {
    settle.current = choose;
  });
  function finishDrag(pointer: number, timeStamp: number, cancel = false) {
    if (moved.pointer !== pointer) {
      return;
    }
    moved.pointer = -1;
    const speed = timeStamp - moved.stamp > 90 ? 0 : moved.velocity;
    if (moved.moved && !cancel) {
      choose(
        Math.round(moved.position + Math.max(-1.3, Math.min(1.3, speed * 105))),
      );
    } else {
      choose(moved.target);
    }
  }

  return (
    <div {...props} className={cn("relative w-full max-w-4xl", className)}>
      <div
        ref={strip}
        className="@container group relative aspect-[2.24] w-full touch-pan-y select-none overflow-hidden"
        onPointerDownCapture={(e) => {
          if (n < 2 || !e.isPrimary || e.button !== 0) {
            return;
          }
          clearTimeout(wheel.current);
          gsap.killTweensOf(moved);
          Object.assign(moved, {
            moved: false,
            pointer: e.pointerId,
            stamp: e.timeStamp,
            start: moved.position,
            velocity: 0,
            x: e.clientX,
          });
          if (e.target instanceof HTMLElement) {
            e.target.setPointerCapture(e.pointerId);
          }
        }}
        onPointerMoveCapture={(e) => {
          if (moved.pointer !== e.pointerId) {
            return;
          }
          const dx = moved.x - e.clientX;
          if (Math.abs(dx) > 5) {
            moved.moved = true;
          }
          if (!moved.moved) {
            return;
          }
          const next = moved.start + dx / moved.step;
          moved.velocity =
            0.4 * moved.velocity +
            (0.6 * (next - moved.position)) /
              Math.max(8, e.timeStamp - moved.stamp);
          moved.position = next;
          moved.stamp = e.timeStamp;
          if (!reduced) {
            repaint.current();
          }
        }}
        onPointerUpCapture={(event) =>
          finishDrag(event.pointerId, event.timeStamp)
        }
        onPointerCancelCapture={(event) =>
          finishDrag(event.pointerId, event.timeStamp, true)
        }
        onLostPointerCapture={(event) =>
          finishDrag(event.pointerId, event.timeStamp, true)
        }
      >
        <canvas
          inert
          className="pointer-events-none absolute inset-0 size-full"
          ref={canvas}
        />
        {Array.from({ length: total }, (_, i) => ({
          index: i,
          photo: images[i % n],
        })).map(({ photo, index }) => {
          const current = wrap(selected, total) === index;
          return (
            <button
              type="button"
              aria-label={photo.alt}
              key={`${photo.src}-${index}`}
              aria-pressed={current}
              data-flex-reel-card=""
              tabIndex={current ? 0 : -1}
              className="focus-ring absolute top-1/2 left-1/2 aspect-[1.65] @md:w-[42%] w-[56%] cursor-grab rounded-xl outline-none active:cursor-grabbing"
              style={{
                transform: "translate(-50%,-50%)",
                visibility: current ? "visible" : "hidden",
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = selected + (e.key === "ArrowRight" ? 1 : -1);
                  choose(next);
                  strip.current
                    ?.querySelectorAll("button")
                    [wrap(next, total)]?.focus({ preventScroll: true });
                }
              }}
              onClick={(e) => {
                if (e.detail && moved.moved) {
                  return;
                }
                const delta =
                  wrap(index - selected + total / 2, total) - total / 2;
                choose(selected + (delta || 1));
              }}
            >
              <span className="pointer-events-none block size-full">
                <span
                  data-photo=""
                  className="block size-full overflow-hidden bg-muted group-data-ribbon-ready:opacity-0"
                >
                  <img
                    src={photo.src}
                    alt=""
                    draggable={false}
                    className="size-full object-cover"
                  />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center">
        {images.map((photo, i) => (
          <button
            type="button"
            key={photo.src}
            aria-label={`Show ${photo.alt}`}
            aria-pressed={i === active}
            onClick={() => choose(selected + wrap(i - active + mid, n) - mid)}
            className="focus-ring grid size-10 place-items-center rounded-full outline-none"
          >
            <span
              className={cn(
                "size-1.5 rounded-full bg-foreground/30",
                i === active && "bg-foreground",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
