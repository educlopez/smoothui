"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/** Smallest font size the fit shrinks the value to, in pixels. */
const FIT_FLOOR = 10;
/** Smallest font size of the CSS first pass, in pixels (0.75rem). */
const CSS_FLOOR = 12;
/** Largest value font size, in pixels (1.875rem). */
const DEFAULT_MAX = 30;
/** Value size of the CSS first pass, as a share of the box width. */
const VALUE_CQW = 22;
/** Starting font size of the hidden measuring copies, in pixels; the fit resizes them as it measures. */
const MEASURE_SIZE = 100;
/** Line height of the value. */
const LINE_HEIGHT = 1.15;
/** Width the fitted value may use, so rounding never tips it over the edge. */
const SAFETY = 0.97;
/** Vertical gap between the rows, in pixels (gap-0.5). */
const ROW_GAP = 2;

const VALUE_CLASS = "font-semibold text-foreground tabular-nums leading-[1.15]";

export interface ChartCenterStatProps extends Omit<
  ComponentProps<"div">,
  "children" | "title"
> {
  /** Small element above the text, such as an icon. */
  adornment?: ReactNode;
  /** Custom content in place of the value and label. It gets the box and its container units, without the fit. */
  children?: ReactNode;
  /** Short form of the value (`48.3K`), shown when the full one does not fit at the smallest size. */
  compactValue?: string;
  /** Shrinks, then compacts, then truncates the value so it never leaves the hole. Defaults to true. */
  fit?: boolean;
  /** Space kept between the text and the edge of the inscribed square, in pixels. Defaults to 4 % of the radius, at least 2. */
  inset?: number;
  /** The line under (or above) the value. */
  label?: ReactNode;
  labelClassName?: string;
  /** Where the label sits. Defaults to `below`. */
  labelPosition?: "above" | "below";
  /** Largest value font size in pixels. Defaults to 30. */
  maxFontSize?: number;
  /** Smallest value font size the fit goes down to before it compacts, in pixels. Defaults to 10. */
  minFontSize?: number;
  /** Radius of the hole, in pixels. The text lays out in the square inscribed in it. */
  radius: number;
  /** The value, already formatted, with any prefix and suffix. */
  value?: string;
  valueClassName?: string;
}

interface FitResult {
  compact: boolean;
  fontSize: number;
  key: string;
  truncated: boolean;
}

/** The side of the square inscribed in a circle of `radius`, less `inset` on each edge. */
export function chartCenterSide(radius: number, inset?: number): number {
  const pad = inset ?? Math.max(2, radius * 0.04);
  return Math.max(0, radius * Math.SQRT2 - pad * 2);
}

/**
 * The statistic in the hole of a donut, ring, radial chart or dial: a value and a label laid out in the square
 * inscribed in the hole, so the text never crosses the ring. The first paint sizes the value with container units;
 * on the client the fit measures it, shrinks it down to `minFontSize`, then switches to `compactValue`, then
 * truncates it. The full value always stays in the accessible text and, when it is shortened, in the tooltip.
 */
export function ChartCenterStat({
  radius,
  value,
  compactValue,
  label,
  labelPosition = "below",
  adornment,
  fit = true,
  inset,
  minFontSize = FIT_FLOOR,
  maxFontSize = DEFAULT_MAX,
  className,
  valueClassName,
  labelClassName,
  children,
  style,
  ref,
  ...props
}: ChartCenterStatProps) {
  const side = chartCenterSide(radius, inset);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const setBox = useCallback(
    (node: HTMLDivElement | null) => {
      boxRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );
  const labelRef = useRef<HTMLSpanElement>(null);
  const adornmentRef = useRef<HTMLSpanElement>(null);
  const fullRef = useRef<HTMLSpanElement>(null);
  const compactRef = useRef<HTMLSpanElement>(null);
  const [result, setResult] = useState<FitResult | null>(null);

  const hasCompact =
    compactValue !== undefined && compactValue !== "" && compactValue !== value;
  const key = `${value ?? ""}\u0000${hasCompact ? compactValue : ""}`;
  const custom = children !== undefined && children !== null;
  const active = fit && !custom && value !== undefined;
  const floor = Math.min(minFontSize, maxFontSize);

  const measure = useCallback(() => {
    const box = boxRef.current;
    const full = fullRef.current;
    if (!(active && box && full) || box.clientWidth <= 0) {
      return;
    }
    // Rects include any ancestor transform; client sizes do not. Work in layout pixels.
    const scale = box.getBoundingClientRect().width / box.clientWidth || 1;
    const width = box.clientWidth;
    // Rows the container query hid measure 0 and take no gap.
    let reserved = 0;
    for (const row of [labelRef.current, adornmentRef.current]) {
      const height = row?.offsetHeight ?? 0;
      if (height > 0) {
        reserved += height + ROW_GAP;
      }
    }
    const cap = Math.max(
      floor,
      Math.min(
        maxFontSize,
        (box.clientHeight - reserved) / LINE_HEIGHT,
        Math.max(CSS_FLOOR, (VALUE_CQW / 100) * width),
      ),
    );
    const limit = width * SAFETY;
    // The hidden copy is absolutely placed, so resizing it reflows nothing else.
    const widthAt = (el: HTMLElement, size: number) => {
      el.style.fontSize = `${size}px`;
      return el.getBoundingClientRect().width / scale;
    };
    // Width does not scale exactly with size (optical sizes, hinting): estimate, correct, then step down.
    const fitSize = (el: HTMLElement) => {
      let size = cap;
      for (let step = 0; step < 3; step += 1) {
        const measured = widthAt(el, size);
        if (measured <= limit && (size >= cap || limit - measured < 1)) {
          break;
        }
        size = Math.min(cap, (size * limit) / Math.max(measured, 0.001));
      }
      size = Math.floor(size * 4) / 4;
      while (size >= floor && widthAt(el, size) > limit) {
        size -= 0.25;
      }
      return size;
    };
    const fullSize = fitSize(full);
    let next: Omit<FitResult, "key">;
    if (fullSize >= floor) {
      next = { compact: false, fontSize: fullSize, truncated: false };
    } else if (compactRef.current) {
      const compactEl = compactRef.current;
      const compactSize = fitSize(compactEl);
      if (compactSize >= floor) {
        next = { compact: true, fontSize: compactSize, truncated: false };
      } else {
        // Neither fits: truncate whichever is shorter (in some locales the compact form is the longer one).
        const compactShorter = widthAt(compactEl, floor) < widthAt(full, floor);
        next = { compact: compactShorter, fontSize: floor, truncated: true };
      }
    } else {
      next = { compact: false, fontSize: floor, truncated: true };
    }
    const fontSize = Math.floor(next.fontSize * 4) / 4;
    setResult((prev) =>
      prev &&
      prev.key === key &&
      prev.compact === next.compact &&
      prev.truncated === next.truncated &&
      prev.fontSize === fontSize
        ? prev
        : { ...next, fontSize, key },
    );
  }, [active, floor, maxFontSize, key]);

  // One measurement per change of value, size or label, before paint.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the box size and the label rows are what trigger a re-measure.
  useLayoutEffect(() => {
    measure();
  }, [measure, side, label, adornment, valueClassName, labelClassName]);

  useEffect(() => {
    if (!active) {
      return;
    }
    const box = boxRef.current;
    let alive = true;
    const run = () => {
      if (alive) {
        measure();
      }
    };
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(run);
    if (box && observer) {
      observer.observe(box);
    }
    const fonts = typeof document === "undefined" ? undefined : document.fonts;
    fonts?.ready.then(run).catch(() => undefined);
    fonts?.addEventListener("loadingdone", run);
    return () => {
      alive = false;
      observer?.disconnect();
      fonts?.removeEventListener("loadingdone", run);
    };
  }, [active, measure]);

  const fitted = active && result?.key === key ? result : null;
  const shown = fitted?.compact && hasCompact ? compactValue : value;
  const shortened = Boolean(fitted && (fitted.compact || fitted.truncated));
  let fitMode: "full" | "compact" | "truncated" | undefined;
  if (fitted?.truncated) {
    fitMode = "truncated";
  } else if (fitted) {
    fitMode = fitted.compact ? "compact" : "full";
  }
  const valueSize = fitted
    ? `${fitted.fontSize}px`
    : `clamp(${CSS_FLOOR}px, ${VALUE_CQW}cqw, ${maxFontSize}px)`;

  const labelNode =
    label === undefined || label === null || label === "" ? null : (
      <span
        ref={labelRef}
        data-slot="chart-center-stat-label"
        className={cn(
          "block @max-[32px]:hidden max-w-full shrink-0 truncate text-[clamp(0.625rem,9cqw,0.75rem)] text-muted-foreground leading-tight",
          labelClassName,
        )}
      >
        {label}
      </span>
    );

  return (
    <div
      data-slot="chart-center-stat"
      {...props}
      ref={setBox}
      className={cn(
        "@container relative flex shrink-0 flex-col items-center justify-center gap-0.5 text-center",
        !custom && "overflow-hidden",
        className,
      )}
      style={{ height: side, width: side, ...style }}
    >
      {custom ? (
        children
      ) : (
        <>
          {adornment ? (
            <span
              ref={adornmentRef}
              className="flex @max-[48px]:hidden shrink-0"
            >
              {adornment}
            </span>
          ) : null}
          {labelPosition === "above" ? labelNode : null}
          {value === undefined ? null : (
            <>
              <span
                aria-hidden="true"
                data-slot="chart-center-stat-value"
                data-fit={fitMode}
                title={shortened ? value : undefined}
                className={cn(
                  VALUE_CLASS,
                  // Below one legible line the value is left to the accessible text.
                  "block @max-[12px]:hidden max-w-full shrink-0 truncate",
                  valueClassName,
                )}
                style={{ fontSize: valueSize }}
              >
                {shown}
              </span>
              <span className="sr-only">{value}</span>
            </>
          )}
          {labelPosition === "below" ? labelNode : null}
          {active ? (
            <>
              <span
                ref={fullRef}
                aria-hidden="true"
                className={cn(
                  VALUE_CLASS,
                  valueClassName,
                  "pointer-events-none invisible absolute top-0 left-0 w-max max-w-none whitespace-nowrap",
                )}
                style={{ fontSize: MEASURE_SIZE }}
              >
                {value}
              </span>
              {hasCompact ? (
                <span
                  ref={compactRef}
                  aria-hidden="true"
                  className={cn(
                    VALUE_CLASS,
                    valueClassName,
                    "pointer-events-none invisible absolute top-0 left-0 w-max max-w-none whitespace-nowrap",
                  )}
                  style={{ fontSize: MEASURE_SIZE }}
                >
                  {compactValue}
                </span>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
