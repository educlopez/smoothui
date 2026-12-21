"use client";
import { cn } from "@repo/smoothui-utils";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";

export interface MeasureLensProps {
  children: ReactNode;
  className?: string;
}
interface Rect {
  height: number;
  width: number;
  x: number;
  y: number;
}
interface Measured extends Rect {
  gap: number;
  id: string;
  padding: number;
  radius: number;
}
const intersects = (a: Rect, b: Rect) =>
  a.x + a.width > b.x &&
  a.x < b.x + b.width &&
  a.y + a.height > b.y &&
  a.y < b.y + b.height;

export default function MeasureLens({ children, className }: MeasureLensProps) {
  const stage = useRef<HTMLButtonElement>(null);
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);
  const [selection, setSelection] = useState<Rect | null>(null);
  const [measured, setMeasured] = useState<Measured[]>([]);
  function point(event: PointerEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }
  function measure(rect: Rect) {
    const frame = stage.current?.getBoundingClientRect();
    if (!frame) {
      return;
    }
    setMeasured(
      Array.from(
        stage.current?.querySelectorAll<HTMLElement>("[data-measure-lens]") ??
          [],
        (node) => {
          const b = node.getBoundingClientRect();
          const styles = getComputedStyle(node);
          return {
            gap: Number.parseFloat(styles.columnGap) || 0,
            height: b.height,
            id: node.dataset.measureLens ?? "",
            padding: Number.parseFloat(styles.paddingInlineStart) || 0,
            radius: Number.parseFloat(styles.borderTopLeftRadius) || 0,
            width: b.width,
            x: b.x - frame.x,
            y: b.y - frame.y,
          };
        },
      ).filter((rectangle) => intersects(rectangle, rect)),
    );
  }
  function all() {
    if (selection) {
      setSelection(null);
      return;
    }
    const frame = stage.current?.getBoundingClientRect();
    if (frame) {
      const rect = {
        height: frame.height - 2,
        width: frame.width - 2,
        x: 1,
        y: 1,
      };
      setSelection(rect);
      measure(rect);
    }
  }
  return (
    <button
      aria-label="Measure the layout. Drag an area or press Enter to inspect all."
      className={cn(
        "focus-ring relative grid min-h-[min(22rem,100dvh)] w-full cursor-crosshair touch-none select-none place-items-center overflow-hidden px-8 py-4 outline-none focus-visible:ring-inset",
        className,
      )}
      onClick={(event) => {
        if (event.detail === 0) {
          all();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setSelection(null);
        }
      }}
      onLostPointerCapture={() => {
        if (origin.current) {
          origin.current = null;
          setSelection(null);
        }
      }}
      onPointerCancel={() => {
        origin.current = null;
        setSelection(null);
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        origin.current = { ...point(event), id: event.pointerId };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const a = origin.current;
        if (a?.id !== event.pointerId) {
          return;
        }
        const b = point(event);
        const next = {
          height: Math.abs(a.y - b.y),
          width: Math.abs(a.x - b.x),
          x: Math.min(a.x, b.x),
          y: Math.min(a.y, b.y),
        };
        if (next.width >= 3 && next.height >= 3) {
          setSelection(next);
          measure(next);
        }
      }}
      onPointerUp={() => {
        origin.current = null;
        setSelection(null);
      }}
      ref={stage}
      type="button"
    >
      <span className="pointer-events-none block w-full max-w-[20rem]">
        {children}
      </span>
      {selection ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 text-brand"
        >
          <span
            className="absolute border border-brand/70 bg-brand/15"
            data-measure-window=""
            style={{
              height: selection.height,
              left: selection.x,
              top: selection.y,
              width: selection.width,
            }}
          />
          <span
            className="absolute inset-0"
            style={{
              clipPath: `polygon(${selection.x}px ${selection.y}px, ${selection.x + selection.width}px ${selection.y}px, ${selection.x + selection.width}px ${selection.y + selection.height}px, ${selection.x}px ${selection.y + selection.height}px)`,
            }}
          >
            {measured.map((rect) => (
              <span
                className="absolute border border-brand/65 bg-brand/10"
                key={rect.id}
                style={{
                  height: rect.height,
                  left: rect.x,
                  top: rect.y,
                  width: rect.width,
                }}
              >
                {rect.padding >= 8 && rect.width >= 90 ? (
                  <span
                    className="absolute inset-y-0 left-0 border-brand/70 border-r border-dashed bg-brand/10"
                    style={{ width: rect.padding }}
                  />
                ) : null}
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-brand/25 px-1 text-[0.54rem] text-foreground tabular-nums">
                  {Math.round(rect.width)} × {Math.round(rect.height)}
                  {rect.radius > 5 ? ` · R${Math.round(rect.radius)}` : ""}
                  {rect.padding >= 8 && rect.width >= 90
                    ? ` · P${Math.round(rect.padding)}`
                    : ""}
                  {rect.gap >= 4 && rect.width >= 150
                    ? ` · G${Math.round(rect.gap)}`
                    : ""}
                </span>
              </span>
            ))}
          </span>
          <span
            className="absolute -translate-x-full whitespace-nowrap rounded-sm bg-brand/25 px-1 text-[0.58rem] text-foreground tabular-nums"
            style={{
              left: selection.x + selection.width,
              top: selection.y + selection.height + 3,
            }}
          >
            {Math.round(selection.width)} × {Math.round(selection.height)}
          </span>
        </span>
      ) : null}
    </button>
  );
}
