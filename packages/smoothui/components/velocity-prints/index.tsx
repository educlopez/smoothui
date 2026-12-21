"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef } from "react";

export interface VelocityPrint {
  alt: string;
  aspectRatio?: number;
  id?: string;
  src: string;
  width?: number;
  x?: number;
  y?: number;
}

export interface VelocityPrintsProps {
  className?: string;
  label?: string;
  photos: readonly VelocityPrint[];
}

const STRIPS = 40;
const SOFT_STOP = 0.1;
const SCATTER = [
  [8, 8, 18, 1.25],
  [42, 3, 10, 1],
  [72, 14, 19, 0.8],
  [28, 29, 15, 0.8],
  [53, 39, 12, 1],
  [81, 57, 15, 1.25],
  [12, 63, 21, 0.8],
  [43, 74, 14, 1],
] as const;

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  bend: number,
) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const cropW = w / scale;
  const cropH = h / scale;
  const cropX = (image.naturalWidth - cropW) / 2;
  const cropY = (image.naturalHeight - cropH) / 2;
  const dx = w / STRIPS;
  const sourceDx = cropW / STRIPS;
  for (let column = 0; column < STRIPS; column += 1) {
    const u = (column + 0.5) / STRIPS;
    const edge = (2 * u - 1) ** 2;
    const top = y + edge * bend;
    const bottom = y + h + edge * bend * 0.81;
    const overlap = column === STRIPS - 1 ? 0 : 1;
    ctx.drawImage(
      image,
      cropX + sourceDx * column,
      cropY,
      sourceDx,
      cropH,
      x + dx * column,
      top,
      dx + overlap,
      bottom - top,
    );
  }
}

export default function VelocityPrints({
  photos,
  label = "Photo prints",
  className,
}: VelocityPrintsProps) {
  const reduced = useReducedMotion();
  const viewport = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = viewport.current;
    const output = canvas.current;
    const field = track.current;
    if (reduced || !(root && output && field)) {
      return;
    }
    const ctx = output.getContext("2d");
    if (!ctx) {
      return;
    }
    let frame = 0;
    let lastY = root.scrollTop;
    let lastScroll = performance.now() - 34;
    let lastFrame = 0;
    let velocity = 0;
    let target = 0;
    const metrics = () =>
      [...field.querySelectorAll("img")].map((image) => ({
        height: image.offsetHeight,
        image,
        width: image.offsetWidth,
        x: image.offsetLeft,
        y: image.offsetTop,
      }));
    let tiles = metrics();

    function restore() {
      if (field && output) {
        field.removeAttribute("data-bending");
        output.style.opacity = "0";
        output.dataset.bend = "0";
      }
    }

    function draw(now: number) {
      if (!(root && output && ctx && field)) {
        return;
      }
      frame = 0;
      const elapsed = Math.min(42, lastFrame ? now - lastFrame : 16);
      lastFrame = now;
      if (now - lastScroll > 42) {
        target *= Math.exp(-elapsed / 85);
      }
      velocity += (target - velocity) * (1 - Math.exp(-elapsed / 72));
      if (Math.abs(velocity) < SOFT_STOP && Math.abs(target) < SOFT_STOP) {
        restore();
        return;
      }
      const top = root.scrollTop;
      ctx.clearRect(0, 0, root.clientWidth, root.clientHeight);
      for (const photo of tiles) {
        const y = photo.y - top;
        if (
          photo.image.complete &&
          photo.image.naturalWidth &&
          y < root.clientHeight + 34 &&
          y + photo.height > -34
        ) {
          drawPhoto(
            ctx,
            photo.image,
            photo.x,
            y,
            photo.width,
            photo.height,
            velocity * Math.min(1, photo.width / 80),
          );
        }
      }
      field.dataset.bending = "";
      output.dataset.bend = velocity.toFixed(2);
      output.style.opacity = "1";
      frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!(root && output && ctx)) {
        return;
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      output.width = Math.round(dpr * root.clientWidth);
      output.height = Math.round(dpr * root.clientHeight);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      tiles = metrics();
    }
    function onScroll() {
      if (!root) {
        return;
      }
      const now = performance.now();
      const elapsed = Math.min(60, Math.max(12, now - lastScroll));
      const y = root.scrollTop;
      target = Math.min(31, Math.max(-31, (14 * (y - lastY)) / elapsed));
      lastY = y;
      lastScroll = now;
      if (!frame) {
        lastFrame = 0;
        frame = requestAnimationFrame(draw);
      }
    }

    const observer = new ResizeObserver(resize);
    observer.observe(root);
    observer.observe(field);
    resize();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      observer.disconnect();
      cancelAnimationFrame(frame);
      restore();
    };
  }, [reduced]);

  const bands = Math.max(1, Math.ceil(photos.length / SCATTER.length));

  return (
    <div className={cn("relative h-[27rem] max-h-[75vh] w-full", className)}>
      <section
        aria-label={label}
        className="focus-ring size-full overflow-y-auto overscroll-contain outline-none [scrollbar-width:none]"
        ref={viewport}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard access to independent canvas navigation.
        tabIndex={0}
      >
        <div
          className="group relative w-full"
          style={{
            height: `${photos.some((photo) => photo.y !== undefined) ? 72 : bands * 36}rem`,
          }}
          ref={track}
        >
          {photos.map((image, index) => {
            const [x, y, width, ratio] =
              SCATTER[index % SCATTER.length] ?? SCATTER[0];
            const top =
              image.y ?? (y + Math.floor(index / SCATTER.length) * 100) / bands;
            const style: CSSProperties = {
              aspectRatio: image.aspectRatio ?? ratio,
              left: `${image.x ?? x}%`,
              top: `${top}%`,
              width: `${image.width ?? width}%`,
            };
            return (
              <img
                alt={image.alt}
                className="absolute block object-cover group-data-bending:opacity-0"
                draggable={false}
                key={image.id ?? `${image.src}-${top}`}
                src={image.src}
                style={style}
              />
            );
          })}
        </div>
      </section>
      <canvas
        className="pointer-events-none absolute inset-0 size-full opacity-0"
        data-bend="0"
        ref={canvas}
      />
    </div>
  );
}
