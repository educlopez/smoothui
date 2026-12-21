"use client";

import { cn } from "@repo/smoothui-utils";
import { RotateCcw } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { type GlyphBody, settleLetters } from "./physics";

export interface LetterSiltProps {
  className?: string;
  text: string;
}

const WORD_BREAK = /\s+/;

function Rubber() {
  return (
    <svg
      aria-hidden="true"
      className="overflow-visible"
      height="42"
      viewBox="0 0 52 42"
      width="52"
    >
      <path
        d="M5 26l13-16 29 5 1 11-13 12-29-6Z"
        fill="oklch(0.52 0.15 337)"
        stroke="oklch(0.41 0.12 331)"
      />
      <path d="M5 26l13-16 29 5-13 15Z" fill="oklch(0.77 0.16 347)" />
      <path d="M28 12l18 3-13 15-18-3Z" fill="oklch(0.95 0.025 81)" />
      <path d="M34 14l9 1-12 15-10-2Z" fill="oklch(0.65 0.19 254)" />
      <path d="M34 30l13-15v11l-13 12Z" fill="oklch(0.62 0.11 336)" />
      <path
        d="M7 25l12-14 8 1M9 29l22 4"
        fill="none"
        stroke="white"
        strokeOpacity=".65"
      />
    </svg>
  );
}

function paintGlyph(ctx: CanvasRenderingContext2D, bit: GlyphBody) {
  ctx.save();
  ctx.translate(bit.x, bit.y);
  ctx.rotate(bit.angle);
  ctx.fillText(bit.mark, -bit.radius, bit.radius * 0.75);
  ctx.restore();
}

export default function LetterSilt({ text, className }: LetterSiltProps) {
  const words = useMemo(() => {
    let i = 0;
    return text
      .split(WORD_BREAK)
      .filter(Boolean)
      .map((word) => ({
        glyphs: Array.from(word, (mark) => ({ id: i++, mark })),
        index: i,
      }));
  }, [text]);
  const [missing, setMissing] = useState<ReadonlySet<number>>(new Set());
  const [grip, setGrip] = useState<{ x: number; y: number } | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const glyphs = useRef(new Map<number, HTMLSpanElement>());
  const pile = useRef<GlyphBody[]>([]);
  const finger = useRef<number | null>(null);
  const layer = useRef(0);
  const returning = useRef(false);
  const frames = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => () => cancelAnimationFrame(layer.current), []);

  const draw = () => {
    if (layer.current || !paper.current || !surface.current) {
      return;
    }
    const el = surface.current;
    const ctx = el.getContext("2d");
    if (!ctx) {
      return;
    }
    const { clientWidth: w, clientHeight: h } = paper.current;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = getComputedStyle(paper.current).color;
    ctx.font = "600 12px system-ui";
    const step = () => {
      ctx.clearRect(0, 0, w, h);
      let still = true;
      if (returning.current) {
        const box = paper.current?.getBoundingClientRect();
        for (const bit of pile.current) {
          const end = glyphs.current.get(bit.id)?.getBoundingClientRect();
          if (!(box && end)) {
            continue;
          }
          const dx = end.left - box.left - bit.x;
          const dy = end.bottom - box.top - bit.y;
          if (Math.abs(dx) + Math.abs(dy) > 2.5) {
            still = false;
          }
          bit.x += dx * 0.16;
          bit.y += dy * 0.16;
          bit.angle *= 0.85;
          paintGlyph(ctx, bit);
        }
        if (still) {
          pile.current = [];
          returning.current = false;
          setMissing(new Set());
          ctx.clearRect(0, 0, w, h);
        }
      } else {
        const activity = reduced ? 0 : settleLetters(pile.current, w, h - 17);
        still = activity < 0.8 || ++frames.current > 170;
        for (const bit of pile.current) {
          paintGlyph(ctx, bit);
        }
      }
      layer.current = still ? 0 : requestAnimationFrame(step);
    };
    layer.current = requestAnimationFrame(step);
  };

  const erase = (x: number, y: number) => {
    const box = paper.current?.getBoundingClientRect();
    if (!box || returning.current) {
      return;
    }
    const next = new Set(missing);
    const present = new Set(pile.current.map((item) => item.id));
    for (const [id, span] of glyphs.current) {
      if (next.has(id) || present.has(id) || !span.textContent) {
        continue;
      }
      const b = span.getBoundingClientRect();
      if (Math.hypot(b.x + b.width / 2 - x, b.y + b.height / 2 - y) > 17) {
        continue;
      }
      next.add(id);
      frames.current = 0;
      const n = Math.sin(id * 19.17) * 0.5 + 0.5;
      const x0 = b.left - box.left + b.width / 2;
      const r = Math.max(2.8, Math.min(5.2, b.width * 0.49));
      const y0 = reduced
        ? box.height - 17 - r
        : b.top - box.top + b.height * 0.63;
      pile.current.push({
        angle: (n - 0.5) * 2.4,
        id,
        mark: span.textContent,
        oldX: x0 - (n - 0.5) * 3,
        oldY: y0 + n * 2,
        radius: r,
        x: x0,
        y: y0,
      });
    }
    setMissing(next);
    draw();
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (finger.current !== event.pointerId) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    setGrip({ x: event.clientX - box.left, y: event.clientY - box.top });
    erase(event.clientX, event.clientY);
  };
  const release = () => {
    finger.current = null;
    setGrip(null);
  };

  return (
    <section
      aria-label="Erase a printed note"
      className={cn("w-full max-w-80", className)}
    >
      <div
        className={cn(
          "relative isolate min-h-72 overflow-hidden rounded-lg border border-border bg-card px-5 pt-4 pb-20 shadow-sm",
          grip && "cursor-none",
        )}
        data-letter-paper=""
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerMove={drag}
        onPointerUp={release}
        ref={paper}
      >
        <div className="pointer-events-none select-none font-serif text-[0.86rem] text-foreground leading-[1.65]">
          <span className="sr-only">{text}</span>
          <div aria-hidden="true">
            {words.map((word, index) => (
              <span className="inline-block whitespace-nowrap" key={word.index}>
                {word.glyphs.map(({ id, mark }) => (
                  <span
                    className={missing.has(id) ? "invisible" : undefined}
                    key={id}
                    ref={(node) => {
                      if (node) {
                        glyphs.current.set(id, node);
                      } else {
                        glyphs.current.delete(id);
                      }
                    }}
                  >
                    {mark}
                  </span>
                ))}
                {index === words.length - 1 ? null : "\u00A0"}
              </span>
            ))}
          </div>
        </div>
        <canvas
          className="pointer-events-none absolute inset-0 size-full"
          ref={surface}
        />
        <button
          aria-label="Drag eraser, or erase the next group with Enter"
          className={cn(
            "focus-ring absolute bottom-3 left-3 z-10 grid size-11 cursor-grab touch-none place-items-center rounded-lg outline-none drop-shadow-md active:cursor-grabbing",
            grip && "pointer-events-none opacity-0",
          )}
          data-letter-eraser=""
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") {
              return;
            }
            event.preventDefault();
            for (const [id, node] of glyphs.current) {
              if (missing.has(id)) {
                continue;
              }
              const bounds = node.getBoundingClientRect();
              erase(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
              break;
            }
          }}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) {
              return;
            }
            finger.current = event.pointerId;
            paper.current?.setPointerCapture(event.pointerId);
            if (paper.current) {
              const box = paper.current.getBoundingClientRect();
              setGrip({
                x: event.clientX - box.left,
                y: event.clientY - box.top,
              });
            }
          }}
          type="button"
        >
          <Rubber />
        </button>
        {grip ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20 grid size-10 -rotate-12 place-items-center drop-shadow-lg"
            style={{ translate: `${grip.x - 20}px ${grip.y - 20}px` }}
          >
            <Rubber />
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex justify-center">
        <button
          className="focus-ring state-transition flex h-10 items-center gap-1.5 rounded-full bg-muted px-3 text-muted-foreground text-xs outline-none disabled:invisible"
          disabled={!missing.size}
          onClick={() => {
            if (reduced) {
              pile.current = [];
              surface.current
                ?.getContext("2d")
                ?.clearRect(
                  0,
                  0,
                  surface.current.width,
                  surface.current.height,
                );
              setMissing(new Set());
            } else {
              returning.current = true;
              draw();
            }
          }}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-3" />
          Restore note
        </button>
      </div>
    </section>
  );
}
