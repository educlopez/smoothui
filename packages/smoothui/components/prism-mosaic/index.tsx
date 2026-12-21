"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type CSSProperties, useEffect, useRef } from "react";
import { prismProgram } from "./shader";

export interface PrismTile {
  alt: string;
  aspectRatio: number;
  id: string;
  src: string;
  width: number;
  x: number;
  y: number;
}

export interface PrismMosaicProps {
  className?: string;
  label?: string;
  tiles: readonly PrismTile[];
}

function cover(context: CanvasRenderingContext2D, image: HTMLImageElement) {
  const { offsetWidth: w, offsetHeight: h } = image;
  if (!(w && h && image.naturalWidth && image.naturalHeight)) {
    return;
  }
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const width = w / scale;
  const height = h / scale;
  context.drawImage(
    image,
    (image.naturalWidth - width) / 2,
    (image.naturalHeight - height) / 2,
    width,
    height,
    image.offsetLeft,
    image.offsetTop,
    w,
    h,
  );
}

export default function PrismMosaic({
  tiles,
  label = "Prism photo mosaic",
  className,
}: PrismMosaicProps) {
  const root = useRef<HTMLElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const pan = useRef({ x: 0, y: 0 });
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
  } | null>(null);
  const dirty = useRef(true);
  function moveScene(x: number, y: number) {
    const figure = root.current;
    if (!(figure && world.current)) {
      return;
    }
    const next = {
      x: Math.max(-0.3, Math.min(0.3, x)),
      y: Math.max(-0.26, Math.min(0.26, y)),
    };
    pan.current = next;
    dirty.current = true;
    world.current.style.transform = `translate3d(${next.x * 100}%, ${next.y * 100}%, 0)`;
    figure.dataset.pan = `${next.x.toFixed(3)},${next.y.toFixed(3)}`;
  }
  const reduced = useReducedMotion();

  useEffect(() => {
    const figure = root.current;
    const canvas = output.current;
    if (!(figure && canvas) || reduced) {
      return;
    }
    const scene = document.createElement("canvas");
    const context = scene.getContext("2d");
    if (!context) {
      return;
    }

    const photos = [...figure.querySelectorAll("img")];
    let optical = prismProgram(canvas);
    let frame = 0;
    let visible = false;
    let available = false;
    let last = 0;
    let clock = 0;
    let resolution = 1;

    function redraw() {
      if (!(optical && figure && context)) {
        return;
      }
      dirty.current = false;
      context.setTransform(resolution, 0, 0, resolution, 0, 0);
      context.clearRect(0, 0, figure.clientWidth, figure.clientHeight);
      context.translate(
        pan.current.x * figure.clientWidth,
        pan.current.y * figure.clientHeight,
      );
      for (const photo of photos) {
        if (photo.complete && photo.naturalWidth) {
          cover(context, photo);
        }
      }
      try {
        optical.upload(scene);
        available = photos.some(
          (photo) => photo.complete && photo.naturalWidth > 0,
        );
      } catch {
        available = false;
        figure.removeAttribute("data-optical");
      }
    }

    function run(now: number) {
      frame = 0;
      if (!(visible && available && optical && figure && canvas)) {
        return;
      }
      clock += last ? Math.min(42, now - last) * 0.001 : 0;
      last = now;
      if (dirty.current) {
        redraw();
      }
      if (!available) {
        return;
      }
      optical.render(clock);
      figure.dataset.optical = "";
      frame = requestAnimationFrame(run);
    }

    function sync() {
      if (visible && available && optical) {
        if (!frame) {
          last = 0;
          frame = requestAnimationFrame(run);
        }
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    function paint() {
      if (!(optical && figure && canvas && context)) {
        return;
      }
      const { clientWidth: w, clientHeight: h } = figure;
      if (!(w && h)) {
        return;
      }
      resolution = Math.min(
        1.7,
        window.devicePixelRatio || 1,
        960 / Math.max(w, h),
      );
      scene.width = Math.round(resolution * w);
      scene.height = Math.round(resolution * h);
      canvas.width = scene.width;
      canvas.height = scene.height;
      redraw();
      sync();
    }

    function lose(event: Event) {
      event.preventDefault();
      figure?.removeAttribute("data-optical");
      optical = null;
      sync();
    }

    function restore() {
      if (canvas) {
        optical = prismProgram(canvas);
        paint();
      }
    }

    for (const photo of photos) {
      photo.addEventListener("load", paint);
    }
    const size = new ResizeObserver(paint);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    });
    size.observe(figure);
    visibility.observe(figure);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    paint();
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      visibility.disconnect();
      for (const photo of photos) {
        photo.removeEventListener("load", paint);
      }
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      optical?.dispose();
      figure.removeAttribute("data-optical");
    };
  }, [reduced]);

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: The named canvas region is the drag surface and supports arrow keys.
    <section
      aria-label={label}
      aria-description="Drag or use the arrow keys to pan the mosaic."
      className={cn(
        "focus-ring group relative isolate aspect-[1.35] w-full max-w-[43rem] cursor-grab touch-none select-none overflow-hidden outline-none data-[panning]:cursor-grabbing",
        className,
      )}
      data-prism-mosaic=""
      onKeyDown={(event) => {
        switch (event.key) {
          case "ArrowLeft":
            moveScene(pan.current.x - 0.045, pan.current.y);
            break;
          case "ArrowRight":
            moveScene(pan.current.x + 0.045, pan.current.y);
            break;
          case "ArrowUp":
            moveScene(pan.current.x, pan.current.y - 0.045);
            break;
          case "ArrowDown":
            moveScene(pan.current.x, pan.current.y + 0.045);
            break;
          default:
            return;
        }
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id: event.pointerId,
          startX: pan.current.x,
          startY: pan.current.y,
          x: event.clientX,
          y: event.clientY,
        };
        event.currentTarget.dataset.panning = "";
      }}
      onPointerMove={(event) => {
        const { current } = drag;
        if (current?.id !== event.pointerId) {
          return;
        }
        moveScene(
          current.startX +
            (event.clientX - current.x) / event.currentTarget.clientWidth,
          current.startY +
            (event.clientY - current.y) / event.currentTarget.clientHeight,
        );
      }}
      onLostPointerCapture={(event) => {
        if (drag.current?.id === event.pointerId) {
          drag.current = null;
          delete event.currentTarget.dataset.panning;
        }
      }}
      onPointerCancel={(event) => {
        if (drag.current?.id === event.pointerId) {
          moveScene(drag.current.startX, drag.current.startY);
        }
      }}
      ref={root}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard access to independent canvas navigation.
      tabIndex={0}
    >
      <div className="absolute inset-0" ref={world}>
        {tiles.map((tile) => {
          const style: CSSProperties = {
            aspectRatio: tile.aspectRatio,
            left: `${tile.x}%`,
            top: `${tile.y}%`,
            width: `${tile.width}%`,
          };
          return (
            <img
              alt={tile.alt}
              className="absolute block object-cover group-data-optical:opacity-0"
              draggable={false}
              key={tile.id}
              src={tile.src}
              style={style}
            />
          );
        })}
      </div>
      <canvas
        className="pointer-events-none absolute inset-0 size-full opacity-0 group-data-optical:opacity-100"
        ref={output}
      />
    </section>
  );
}
