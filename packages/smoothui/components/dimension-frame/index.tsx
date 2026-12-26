"use client";

import { cn } from "@repo/smoothui-utils";
import {
  MoveDiagonal,
  MoveDiagonal2,
  MoveHorizontal,
  MoveVertical,
} from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";

interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}
export interface DimensionFrameProps {
  className?: string;
  initialHeight?: number;
  initialWidth?: number;
  onResize?: (size: { width: number; height: number }) => void;
}

const W = 440;
const H = 300;
const MIN = 48;
const handles = [
  ["top left", -1, -1],
  ["top", 0, -1],
  ["top right", 1, -1],
  ["left", -1, 0],
  ["right", 1, 0],
  ["bottom left", -1, 1],
  ["bottom", 0, 1],
  ["bottom right", 1, 1],
] as const;
const bound = (n: number, min: number, max: number) =>
  Math.round(Math.max(min, Math.min(max, n)));

export function resizeFrame(
  box: Box,
  u: number,
  v: number,
  dx: number,
  dy: number,
): Box {
  const right = box.x + box.width,
    bottom = box.y + box.height;
  const x = u < 0 ? bound(box.x + dx, 0, right - MIN) : box.x;
  const y = v < 0 ? bound(box.y + dy, 0, bottom - MIN) : box.y;
  return {
    height:
      v === 0
        ? box.height
        : (v < 0 ? bottom : bound(bottom + dy, y + MIN, H)) - y,
    width:
      u === 0 ? box.width : (u < 0 ? right : bound(right + dx, x + MIN, W)) - x,
    x,
    y,
  };
}

export default function DimensionFrame({
  className,
  initialWidth = 224,
  initialHeight = 154,
  onResize,
}: DimensionFrameProps) {
  const [box, setBox] = useState<Box>(() => ({
    height: bound(initialHeight, MIN, H - 48),
    width: bound(initialWidth, MIN, W - 55),
    x: 55,
    y: 48,
  }));
  const [active, setActive] = useState<string>();
  const [held, setHeld] = useState(false);
  const [editing, setEditing] = useState<"width" | "height">();
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const widthButton = useRef<HTMLButtonElement>(null);
  const heightButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const stage = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    box: Box;
    id: number;
    x: number;
    y: number;
    sx: number;
    sy: number;
  } | null>(null);
  useLayoutEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);
  function update(next: Box, notify = false) {
    setBox(next);
    if (notify) {
      onResize?.({ height: next.height, width: next.width });
    }
  }
  function finishEditing(accept: boolean, restore: boolean) {
    if (accept && editing && draft.trim() && Number.isFinite(Number(draft))) {
      const delta = Number(draft) - box[editing];
      update(
        resizeFrame(
          box,
          1,
          1,
          editing === "width" ? delta : 0,
          editing === "height" ? delta : 0,
        ),
        true,
      );
    }
    setEditing(undefined);
    if (restore) {
      const source = editing === "height" ? heightButton : widthButton;
      requestAnimationFrame(() => source.current?.focus());
    }
  }
  function dimension(axis: "width" | "height") {
    const position =
      axis === "width" ? "right-3 top-full mt-2" : "bottom-3 left-full ml-2";
    return (
      <div className={cn("absolute z-20", position)}>
        {editing === axis ? (
          <input
            aria-label={axis === "width" ? "Frame width" : "Frame height"}
            className="focus-ring h-8 w-14 rounded-lg border border-brand bg-card px-1 text-center text-base text-foreground tabular-nums outline-none"
            id={`${id}-${axis}`}
            inputMode="numeric"
            onBlur={() => finishEditing(true, false)}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" || event.key === "Enter") {
                event.preventDefault();
                finishEditing(event.key === "Enter", true);
              }
            }}
            ref={inputRef}
            type="text"
            value={draft}
          />
        ) : (
          <button
            aria-label={`Edit frame ${axis}: ${box[axis]} pixels`}
            className={cn(
              "focus-ring state-transition min-h-8 rounded-full bg-brand/15 px-2 text-foreground text-xs tabular-nums outline-none hover:bg-brand/25",
              active && "bg-brand/25",
            )}
            data-frame-dimension={axis}
            onClick={() => {
              setDraft(String(box[axis]));
              setEditing(axis);
            }}
            ref={axis === "width" ? widthButton : heightButton}
            type="button"
          >
            {box[axis]}
          </button>
        )}
      </div>
    );
  }
  return (
    <div
      className={cn(
        "relative aspect-[44/30] w-[min(calc(100%_-_5rem),29rem)]",
        className,
      )}
      data-dimension-stage=""
      ref={stage}
    >
      <div
        className="absolute border border-brand/75 border-dashed"
        data-dimension-frame=""
        data-held={held || undefined}
        style={{
          height: `${(box.height / H) * 100}%`,
          left: `${(box.x / W) * 100}%`,
          top: `${(box.y / H) * 100}%`,
          width: `${(box.width / W) * 100}%`,
        }}
      >
        {handles.map(([name, u, v]) => {
          let Arrows = MoveDiagonal;
          let cursor = "cursor-nesw-resize";
          if (v === 0) {
            Arrows = MoveHorizontal;
            cursor = "cursor-ew-resize";
          } else if (u === 0) {
            Arrows = MoveVertical;
            cursor = "cursor-ns-resize";
          } else if (u === v) {
            Arrows = MoveDiagonal2;
            cursor = "cursor-nwse-resize";
          }
          return (
            <button
              aria-label={`Resize ${name}`}
              className={cn(
                "focus-ring absolute -translate-x-1/2 -translate-y-1/2 touch-none rounded-sm border border-brand bg-card outline-none before:absolute before:inset-[-14px] pointer-coarse:before:-inset-4 before:content-['']",
                "group size-2.5 rounded-full hover:border-transparent hover:bg-transparent focus-visible:border-transparent focus-visible:bg-transparent active:bg-transparent",
                cursor,
              )}
              data-frame-handle={name}
              key={name}
              onBlur={() => setActive(undefined)}
              onFocus={() => setActive(name)}
              onPointerEnter={() => setActive(name)}
              onPointerLeave={() => {
                if (!gesture.current) {
                  setActive(undefined);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && gesture.current) {
                  update(gesture.current.box);
                  gesture.current = null;
                  setHeld(false);
                  return;
                }
                const step = event.shiftKey ? 10 : 1;
                const dx =
                  (Number(event.key === "ArrowRight") -
                    Number(event.key === "ArrowLeft")) *
                  step;
                const dy =
                  (Number(event.key === "ArrowDown") -
                    Number(event.key === "ArrowUp")) *
                  step;
                if (dx || dy) {
                  event.preventDefault();
                  update(resizeFrame(box, u, v, dx, dy), true);
                }
              }}
              onPointerDown={(event) => {
                if (event.button !== 0 || !event.isPrimary || !stage.current) {
                  return;
                }
                const bounds = stage.current.getBoundingClientRect();
                gesture.current = {
                  box,
                  id: event.pointerId,
                  sx: W / bounds.width,
                  sy: H / bounds.height,
                  x: event.clientX,
                  y: event.clientY,
                };
                setActive(name);
                setHeld(true);
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const { current } = gesture;
                if (current?.id === event.pointerId) {
                  update(
                    resizeFrame(
                      current.box,
                      u,
                      v,
                      (event.clientX - current.x) * current.sx,
                      (event.clientY - current.y) * current.sy,
                    ),
                  );
                }
              }}
              onPointerUp={(event) => {
                const { current } = gesture;
                if (current?.id === event.pointerId) {
                  update(
                    resizeFrame(
                      current.box,
                      u,
                      v,
                      (event.clientX - current.x) * current.sx,
                      (event.clientY - current.y) * current.sy,
                    ),
                    true,
                  );
                  gesture.current = null;
                  setHeld(false);
                }
              }}
              onPointerCancel={() => {
                if (gesture.current) {
                  update(gesture.current.box);
                  gesture.current = null;
                  setHeld(false);
                }
              }}
              onLostPointerCapture={() => {
                if (gesture.current) {
                  update(gesture.current.box);
                  gesture.current = null;
                  setHeld(false);
                }
              }}
              style={{ left: `${(u + 1) * 50}%`, top: `${(v + 1) * 50}%` }}
              type="button"
            >
              <Arrows
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100"
              />
            </button>
          );
        })}
        {dimension("width")}
        {dimension("height")}
      </div>
    </div>
  );
}
