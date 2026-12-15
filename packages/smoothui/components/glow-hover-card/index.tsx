"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type CSSProperties,
  cloneElement,
  type ReactElement,
  type Ref,
  useEffect,
  useRef,
} from "react";

export interface GlowHoverTheme {
  hue: number;
  lightness: number;
  saturation: number;
}

export interface GlowHoverItem {
  element: ReactElement;
  id: string;
  theme?: GlowHoverTheme;
}

export interface GlowHoverProps {
  className?: string;
  glowIntensity?: number;
  items: GlowHoverItem[];
  maskSize?: number;
}

// Legacy types for backward compatibility
export type GlowHoverCardTheme = GlowHoverTheme;
export type GlowHoverCardItem = GlowHoverItem;
export type GlowHoverCardsProps = GlowHoverProps;

export default function GlowHover({
  items,
  className = "",
  maskSize = 400,
  glowIntensity = 0.15,
}: GlowHoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const originals = useRef(new Map<string, HTMLElement>());
  const outlines = useRef(new Map<string, HTMLDivElement>());
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const overlay = overlayRef.current;
    if (!(container && overlay) || shouldReduceMotion) {
      return;
    }

    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => {
      const area = overlay.getBoundingClientRect();
      const bounds = Array.from(originals.current, ([id, node]) => ({
        corner: getComputedStyle(node).borderRadius,
        id,
        rect: node.getBoundingClientRect(),
      }));
      for (const { id, corner, rect } of bounds) {
        const ink = outlines.current.get(id);
        if (!ink) {
          continue;
        }
        ink.style.borderRadius = corner;
        ink.style.width = `${rect.width}px`;
        ink.style.height = `${rect.height}px`;
        ink.style.transform = `translate(${rect.left - area.left}px, ${rect.top - area.top}px)`;
      }
    };
    const observer = new ResizeObserver(sync);
    observer.observe(container);
    for (const { id } of items) {
      const node = originals.current.get(id);
      if (node) {
        observer.observe(node);
      }
    }
    sync();

    let frame: number | null = null;
    let pointer: { x: number; y: number } | null = null;
    const fade = () => {
      pointer = null;
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      overlay.style.opacity = "0";
    };
    const paint = () => {
      frame = null;
      if (!pointer) {
        return;
      }
      const area = overlay.getBoundingClientRect();
      overlay.style.setProperty("--glow-x", `${pointer.x - area.left}px`);
      overlay.style.setProperty("--glow-y", `${pointer.y - area.top}px`);
      overlay.style.opacity = "1";
    };
    const move = (event: PointerEvent) => {
      if (!hover.matches || event.pointerType === "touch") {
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      frame ??= requestAnimationFrame(paint);
    };

    container.addEventListener("pointermove", move);
    container.addEventListener("pointerleave", fade);
    container.addEventListener("pointercancel", fade);
    hover.addEventListener("change", fade);
    return () => {
      observer.disconnect();
      fade();
      container.removeEventListener("pointermove", move);
      container.removeEventListener("pointerleave", fade);
      container.removeEventListener("pointercancel", fade);
      hover.removeEventListener("change", fade);
    };
  }, [items, shouldReduceMotion]);

  return (
    <div className={cn("relative", className)} ref={containerRef}>
      {items.map(({ id, element }) => {
        const child = element as ReactElement<{ ref?: Ref<HTMLElement> }>;
        const childRef = child.props.ref;
        return cloneElement(child, {
          key: id,
          ref: (node: HTMLElement | null) => {
            if (node) {
              originals.current.set(id, node);
            } else {
              originals.current.delete(id);
            }
            if (typeof childRef === "function") {
              const cleanup = childRef(node);
              if (cleanup) {
                return () => {
                  originals.current.delete(id);
                  cleanup();
                };
              }
            } else if (childRef) {
              childRef.current = node;
            }
          },
        });
      })}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none opacity-0 transition-opacity motion-reduce:hidden"
        ref={overlayRef}
        style={{
          maskImage: `radial-gradient(circle ${Math.max(maskSize / 2, 1)}px at var(--glow-x, 0px) var(--glow-y, 0px), black, transparent)`,
        }}
      >
        {items.map(({ id, theme }) => {
          const color = theme
            ? `hsl(${theme.hue} ${theme.saturation}% ${theme.lightness}%)`
            : "var(--color-brand)";
          const fill = `color-mix(in oklch, ${color} ${Math.min(1, Math.max(0, glowIntensity)) * 100}%, transparent)`;
          return (
            <div
              className="absolute top-0 left-0"
              key={id}
              ref={(node) => {
                if (node) {
                  outlines.current.set(id, node);
                } else {
                  outlines.current.delete(id);
                }
              }}
              style={
                {
                  background: fill,
                  boxShadow: `inset 0 0 0 1px ${color}, 0 0 20px ${fill}`,
                } satisfies CSSProperties
              }
            />
          );
        })}
      </div>
    </div>
  );
}

// Legacy export for backward compatibility
export function GlowHoverCards(props: GlowHoverCardsProps) {
  return <GlowHover {...props} />;
}
