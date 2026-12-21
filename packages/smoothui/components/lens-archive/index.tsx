"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export interface LensArchiveItem {
  id: string;
  src: string;
  title: string;
}
export interface LensArchiveProps {
  className?: string;
  items: readonly LensArchiveItem[];
}

export default function LensArchive({ className, items }: LensArchiveProps) {
  const panel = useRef<HTMLElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const root = panel.current,
      canvas = surface.current;
    if (!(root && canvas) || reduce) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    let frame = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    const images = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
    const cards = Array.from(root.querySelectorAll<HTMLElement>("figure"));
    const art = images.map(() => document.createElement("canvas"));
    function sample(y: number) {
      const n = (y / h) * 2 - 1;
      return h / 2 + ((n * h) / 2) * (1 - 0.225 * Math.abs(n) ** 2);
    }
    const paint = () => {
      frame = 0;
      if (!(w && h && ctx)) {
        return;
      }
      ctx.clearRect(0, 0, w, h);
      const s = root.scrollTop;
      let ready = false;
      for (const [i, card] of cards.entries()) {
        const img = images[i],
          tile = art[i],
          size = card.offsetHeight,
          start = card.offsetTop - s;
        if (!(img.complete && img.naturalWidth && size)) {
          continue;
        }
        if (!tile.width || tile.dataset.ready !== "yes") {
          tile.width = 304;
          tile.height = 260;
          const c = tile.getContext("2d");
          if (!c) {
            continue;
          }
          const ratio = Math.max(
            304 / img.naturalWidth,
            226 / img.naturalHeight,
          );
          c.fillStyle = getComputedStyle(card).backgroundColor;
          c.fillRect(0, 0, 304, 260);
          c.drawImage(
            img,
            (304 - img.naturalWidth * ratio) / 2,
            (226 - img.naturalHeight * ratio) / 2,
            img.naturalWidth * ratio,
            img.naturalHeight * ratio,
          );
          c.fillStyle = getComputedStyle(card).color;
          c.font = "500 15px system-ui";
          c.fillText(items[i].title, 13, 248, 275);
          tile.dataset.ready = "yes";
        }
        for (let y = 0; y < h; y += 2) {
          const a = sample(y) - start,
            b = sample(Math.min(y + 2, h)) - start;
          if (b <= 0 || a >= size) {
            continue;
          }
          const top = Math.max(0, a),
            bottom = Math.min(size, b);
          const edge = Math.abs((2 * y) / h - 1);
          const span =
            card.offsetWidth *
            (1 + 0.58 * Math.max(0, (edge - 0.31) / 0.69) ** 2.4);
          const from = y + (2 * (top - a)) / Math.max(0.001, b - a);
          const line = (2 * (bottom - top)) / Math.max(0.001, b - a);
          ctx.globalAlpha = 1 - 0.58 * edge ** 5;
          ctx.drawImage(
            tile,
            0,
            (top / size) * 260,
            304,
            ((bottom - top) / size) * 260,
            (w - span) / 2,
            from,
            span,
            line + 0.25,
          );
          ready = true;
        }
      }
      root.toggleAttribute("data-lens-ready", ready);
    };
    const invalidate = () => {
      if (!frame) {
        frame = requestAnimationFrame(paint);
      }
    };
    const measure = () => {
      w = root.clientWidth;
      h = root.clientHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      invalidate();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    measure();
    root.addEventListener("scroll", invalidate, { passive: true });
    for (const image of images) {
      image.addEventListener("load", invalidate);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", invalidate);
      for (const image of images) {
        image.removeEventListener("load", invalidate);
      }
      root.removeAttribute("data-lens-ready");
    };
  }, [items, reduce]);
  return (
    <div
      className={cn(
        "relative h-[var(--demo-stage-height,25rem)] w-full",
        className,
      )}
      data-lens-archive=""
    >
      <section
        aria-label="Scroll the print archive"
        className="focus-ring group relative flex h-full flex-col items-center gap-2 overflow-auto px-6 py-24 outline-none [scrollbar-width:none]"
        ref={panel}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the view exposes its native scroll or rotation to keyboard users.
        tabIndex={0}
      >
        {items.map((item) => (
          <figure
            className="w-36 shrink-0 overflow-hidden rounded-sm bg-card text-foreground group-data-lens-ready:opacity-0"
            key={item.id}
          >
            <img
              alt={item.title}
              className="aspect-[1.34] w-full object-cover"
              src={item.src}
            />
            <figcaption className="px-2 py-1 text-[10px]">
              {item.title}
            </figcaption>
          </figure>
        ))}
      </section>
      <canvas
        className="pointer-events-none absolute inset-0 size-full"
        ref={surface}
      />
    </div>
  );
}
