"use client";
import { cn } from "@repo/smoothui-utils";
import { Eraser, Redo2, Undo2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import {
  type PointerEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type InkStudioProps = Omit<ComponentPropsWithRef<"div">, "onChange"> & {
  onChange?: (svg: string) => void;
};
const pens = [
  "foreground",
  "brand",
  "blue",
  "success",
  "warning",
  "info",
  "destructive",
] as const;
interface Line {
  d: string;
  id: number;
  ink: string;
  opacity: number;
  width: number;
}
function serialize(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  for (const target of clone.querySelectorAll("[data-erase-id]")) {
    target.remove();
  }
  clone.removeAttribute("class");
  clone.setAttribute("width", "1200");
  clone.setAttribute("height", "720");
  return new XMLSerializer().serializeToString(clone);
}
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function save(svg: SVGSVGElement, png: boolean) {
  const blob = new Blob([serialize(svg)], {
    type: "image/svg+xml;charset=utf-8",
  });
  if (!png) {
    download(blob, "sketch.svg");
    return;
  }
  const img = new Image(),
    url = URL.createObjectURL(blob);
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 720;
    canvas.getContext("2d")?.drawImage(img, 0, 0);
    URL.revokeObjectURL(url);
    canvas.toBlob((data) => {
      if (data) {
        download(data, "sketch.png");
      }
    });
  };
  img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}
export default function InkStudio({
  className,
  onChange,
  ...props
}: InkStudioProps) {
  const reduced = useReducedMotion(),
    svg = useRef<SVGSVGElement>(null);
  const [ink, set] = useState(0),
    [lines, update] = useState<Line[]>([]),
    drawing = useRef(-1),
    id = useRef(0),
    penTips = useRef<(HTMLSpanElement | null)[]>([]);
  const undo = useRef<Line[][]>([]),
    redo = useRef<Line[][]>([]);
  const notify = useEffectEvent(() => {
    if (svg.current && onChange) {
      onChange(serialize(svg.current));
    }
  });
  useEffect(() => {
    if (lines.length || id.current) {
      notify();
    }
  }, [lines]);
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) {
      return "0 0";
    }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  function erase(e: PointerEvent<SVGSVGElement>) {
    const path = document.elementFromPoint(e.clientX, e.clientY);
    if (!(path && e.currentTarget.contains(path))) {
      return;
    }
    const strokeId =
      path.getAttribute("data-id") ?? path.getAttribute("data-erase-id");
    if (strokeId !== null) {
      update((prev) => prev.filter((line) => String(line.id) !== strokeId));
    }
  }
  const control =
    "focus-ring state-transition grid size-10 place-items-center rounded-lg text-foreground outline-none enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:bg-primary";
  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-xl flex-col items-center gap-3",
        className,
      )}
    >
      <svg
        ref={svg}
        aria-label="Drawing area"
        role="img"
        className="aspect-[5/3] w-full cursor-crosshair touch-none rounded-2xl border border-border bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-card bg-size-[16px_16px]"
        viewBox="0 0 600 360"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) {
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = e.pointerId;
          undo.current = [...undo.current.slice(-49), lines];
          redo.current = [];
          if (ink < 0) {
            erase(e);
            return;
          }
          const tip = penTips.current[ink];
          const color = tip
            ? getComputedStyle(tip).backgroundColor
            : "currentColor";
          update([
            ...lines,
            {
              d: `M${point(e)}l.01 .01`,
              id: ++id.current,
              ink: color,
              opacity: ink === 4 ? 0.5 : 1,
              width: [2, 4, 3, 7, 17, 5, 9][ink] ?? 4,
            },
          ]);
        }}
        onPointerMove={(e) => {
          if (drawing.current !== e.pointerId) {
            return;
          }
          if (ink < 0) {
            erase(e);
            return;
          }
          const p = point(e);
          update((prev) => {
            const last = prev.at(-1);
            return last
              ? [...prev.slice(0, -1), { ...last, d: `${last.d} L${p}` }]
              : prev;
          });
        }}
        onLostPointerCapture={() => {
          drawing.current = -1;
        }}
      >
        {lines.map((line) => (
          <path
            key={line.id}
            data-id={line.id}
            d={line.d}
            stroke={line.ink}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={line.width}
            strokeOpacity={line.opacity}
          />
        ))}
        {/* Fast touch drags can skip a fine line between pointer samples. */}
        {ink < 0 &&
          lines.map((line) => (
            <path
              key={line.id}
              className="pointer-coarse:block hidden"
              data-erase-id={line.id}
              d={line.d}
              fill="none"
              stroke="transparent"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={18}
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </svg>
      <div className="relative -mt-8 flex max-w-full flex-wrap justify-center rounded-3xl border border-border bg-card/95 p-1.5 shadow-lg backdrop-blur-md">
        {pens.map((token, i) => (
          <button
            type="button"
            className={control}
            key={token}
            aria-label={`Ink ${token}`}
            aria-pressed={ink === i}
            onClick={() => set(i)}
          >
            <motion.span
              ref={(node) => {
                penTips.current[i] = node;
              }}
              className="relative block h-8 w-3.5 rounded-b-sm shadow-sm"
              style={{
                backgroundColor: `var(--color-${token})`,
                clipPath:
                  i === 4
                    ? "polygon(0 11%,100% 0,100% 100%,0 100%)"
                    : "polygon(40% 0,60% 0,100% 42%,100% 100%,0 100%,0 42%)",
              }}
              animate={{ scale: ink === i ? 1.12 : 1, y: ink === i ? -6 : 1 }}
              transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
            >
              <span className="absolute inset-x-0 bottom-0 h-[55%] rounded-b-sm border-foreground/10 border-x bg-linear-to-r from-smooth-300 via-smooth-50 to-smooth-400" />
              <span className="absolute inset-x-0 bottom-[40%] h-[3px] bg-inherit" />
            </motion.span>
          </button>
        ))}
        <button
          type="button"
          className={control}
          aria-pressed={ink < 0}
          aria-label="Erase stroke"
          onClick={() => set(-1)}
        >
          <Eraser aria-hidden="true" size={17} />
        </button>
        <button
          type="button"
          className={control}
          aria-label="Undo stroke"
          disabled={!undo.current.length}
          onClick={() => {
            redo.current.push(lines);
            update(undo.current.pop() ?? []);
          }}
        >
          <Undo2 aria-hidden="true" size={17} />
        </button>
        <button
          type="button"
          className={control}
          disabled={!redo.current.length}
          aria-label="Redo stroke"
          onClick={() => {
            undo.current.push(lines);
            update(redo.current.pop() ?? []);
          }}
        >
          <Redo2 aria-hidden="true" size={17} />
        </button>
        {["SVG", "PNG"].map((format) => (
          <button
            type="button"
            key={format}
            disabled={!lines.length}
            aria-label={`Save ${format}`}
            className={cn(control, "font-medium text-xs")}
            onClick={() => {
              if (svg.current) {
                save(svg.current, format === "PNG");
              }
            }}
          >
            {format}
          </button>
        ))}
      </div>
    </div>
  );
}
