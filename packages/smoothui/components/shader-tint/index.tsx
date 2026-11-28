"use client";

import { useReducedMotion } from "motion/react";
import {
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { stepIndex } from "./light";
import type { Palette } from "./types";
import { useLightCanvas } from "./use-light-canvas";

export interface ShaderTintItem {
  id: string;
  label: string;
  mark: ReactNode;
  palette: Palette;
}

export interface ShaderTintProps {
  activeId?: string;
  blend?: boolean;
  className?: string;
  dark?: boolean;
  items: readonly ShaderTintItem[];
  label?: string;
  onActiveChange?: (id: string) => void;
  radius?: number;
}

export default function ShaderTint({
  activeId,
  blend = true,
  className,
  dark = false,
  items,
  label = "Shader tint",
  onActiveChange,
  radius = 1.3,
}: ShaderTintProps) {
  const [internal, setInternal] = useState(items[0]?.id);
  const [pressed, setPressed] = useState(false);
  const dock = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const glowRef = useRef<HTMLCanvasElement>(null);
  const blendRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = Boolean(useReducedMotion());

  const item =
    items.find(({ id }) => id === (activeId ?? internal)) ?? items[0];
  const [spot, setSpot] = useState<{ width: number; x: number; y: number }>();
  const currentId = item?.id;

  useLayoutEffect(() => {
    const host = dock.current;
    const tile = currentId ? tiles.current.get(currentId) : undefined;
    if (!(tile && host)) {
      return;
    }
    const measure = () =>
      setSpot({
        width: tile.offsetWidth,
        x: tile.offsetLeft + tile.offsetWidth / 2,
        y: tile.offsetTop + tile.offsetHeight / 2,
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    observer.observe(tile);
    for (const { id } of items) {
      const sibling = tiles.current.get(id);
      if (sibling && sibling !== tile) {
        observer.observe(sibling);
      }
    }
    return () => observer.disconnect();
  }, [currentId, items]);

  useLightCanvas(
    { blendRef, glowRef },
    item && spot
      ? {
          dark,
          palette: item.palette,
          pressed,
          radius: spot.width * 1.15 * radius,
          reducedMotion,
          x: spot.x,
          y: spot.y,
        }
      : null
  );

  const select = (id: string) => {
    if (currentId !== id) {
      setInternal(id);
      onActiveChange?.(id);
    }
  };

  const handleArrow = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    const next =
      items[stepIndex(index, event.key === "ArrowLeft" ? -1 : 1, items.length)];
    if (next) {
      tiles.current.get(next.id)?.focus();
    }
  };

  const blendMode = dark ? "darken" : "lighten";

  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      <div
        className="relative isolate flex flex-wrap justify-center gap-3 overflow-hidden rounded-3xl bg-smooth-200 p-3 ring-1 ring-foreground/8 sm:gap-6 sm:p-6"
        ref={dock}
      >
        <canvas
          className="pointer-events-none absolute inset-0 size-full"
          inert
          ref={glowRef}
        />
        {items.map(({ id, label: name, mark }, index) => (
          <button
            aria-label={name}
            aria-pressed={id === currentId}
            className="focus-ring relative grid size-12 shrink-0 touch-manipulation select-none place-items-center rounded-full bg-background outline-none ring-1 ring-foreground/8 transition-transform active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none sm:size-14"
            key={id}
            onClick={() => select(id)}
            onFocus={() => select(id)}
            onKeyDown={(event) => handleArrow(event, index)}
            onPointerCancel={() => setPressed(false)}
            onPointerDown={() => setPressed(true)}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                select(id);
              }
            }}
            onPointerLeave={() => setPressed(false)}
            onPointerUp={() => setPressed(false)}
            ref={(node) => {
              if (node) {
                tiles.current.set(id, node);
              } else {
                tiles.current.delete(id);
              }
            }}
            type="button"
          >
            <span className="grid size-8 place-items-center [&>svg]:size-full">
              {mark}
            </span>
          </button>
        ))}
        <canvas
          className="pointer-events-none absolute inset-0 size-full"
          inert
          ref={blendRef}
          style={{ mixBlendMode: blend ? blendMode : "normal" }}
        />
      </div>
    </fieldset>
  );
}
