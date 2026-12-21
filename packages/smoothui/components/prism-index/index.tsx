"use client";

import { cn } from "@repo/smoothui-utils";
import {
  cancelFrame,
  frame,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { SPRING_DEFAULT } from "../../lib/animation";
import { type LensStop, makeRefractionMap, trackLens } from "./optics";

export interface PrismIndexItem {
  /** Optional link destination. Omit for a button action. */
  href?: string;
  label: string;
  value: string;
}

export type PrismIndexProps = Omit<
  ComponentPropsWithRef<"nav">,
  "children" | "onSelect"
> & {
  items: readonly PrismIndexItem[];
  /** Identifies the current page or selected action. */
  current?: string;
  /** Keep the lens over the current item when not interacting. */
  restingLens?: boolean;
  onSelect?: (value: string) => void;
};

const row = "flex min-h-10 items-center px-2.5 text-sm md:min-h-8";
const restHeight = 34;
const travelSpring = { ...SPRING_DEFAULT, bounce: 0, duration: 0.26 };
const settleDelay = 105;

export default function PrismIndex({
  items,
  current,
  restingLens = false,
  onSelect,
  className,
  ref,
  ...props
}: PrismIndexProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const host = useRef<HTMLUListElement>(null);
  const target = useRef<{
    pointer?: number;
    focus?: string;
    settled?: boolean;
  }>({});
  const rows = useRef<LensStop[]>([]);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const goal = useRef<LensStop | undefined>(undefined);
  const shown = useRef(false);
  const apertureBounds = useRef({ height: 0, width: 0 });
  const x = useSpring(0, travelSpring);
  const y = useSpring(0, travelSpring);
  const width = useSpring(64, travelSpring);
  const opacity = useSpring(0, SPRING_DEFAULT);
  const clip = useMotionValue("inset(0 100% 100% 0)");
  const origin = useMotionValue("0px 0px");
  const velocity = useVelocity(y);
  const speed = useTransform(velocity, (value) =>
    Math.min(1, Math.abs(value) / 440),
  );
  const swell = useSpring(speed, { ...SPRING_DEFAULT, duration: 0.16 });
  const lensX = useMotionValue(0);
  const lensY = useMotionValue(0);
  const lensWidth = useMotionValue(64);
  const lensHeight = useMotionValue(restHeight);
  const radius = useMotionValue(10);
  const dispersion = useTransform(swell, [0, 1], [18, 30]);
  const [map, setMap] = useState<string>();
  useEffect(() => {
    if (!reduced) {
      setMap(makeRefractionMap());
    }
  }, [reduced]);
  const syncOptics = useCallback(() => {
    const { width: fullWidth, height: fullHeight } = apertureBounds.current;
    const energy = reduced ? 0 : Math.max(0, Math.min(1, swell.get()));
    const h = restHeight + energy * 15;
    const r = 10 + energy * 13;
    const left = x.get() - energy * 3;
    const top = y.get() - h / 2;
    const aperture = width.get() + energy * 6;
    lensX.set(left);
    lensY.set(top);
    lensWidth.set(aperture);
    lensHeight.set(h);
    radius.set(r);
    clip.set(
      `inset(${top}px ${fullWidth - left - aperture}px ${fullHeight - top - h}px ${left}px round ${r}px)`,
    );
    origin.set(`${left + aperture / 2}px ${y.get()}px`);
  }, [
    clip,
    lensHeight,
    lensWidth,
    lensX,
    lensY,
    origin,
    radius,
    reduced,
    swell,
    width,
    x,
    y,
  ]);
  const queueOptics = useCallback(() => {
    frame.preRender(syncOptics);
  }, [syncOptics]);
  useMotionValueEvent(swell, "change", queueOptics);
  useMotionValueEvent(x, "change", queueOptics);
  useMotionValueEvent(y, "change", queueOptics);
  useMotionValueEvent(width, "change", queueOptics);
  useEffect(
    () => () => {
      clearTimeout(settleTimer.current);
      cancelFrame(syncOptics);
    },
    [syncOptics],
  );

  const measure = useCallback(() => {
    const { pointer, focus, settled } = target.current;
    const value = focus ?? (restingLens ? current : undefined);
    const stop =
      pointer === undefined
        ? rows.current.find((entry) => entry.key === value)
        : trackLens(rows.current, pointer, Boolean(reduced || settled));
    if (!stop) {
      if (reduced) {
        opacity.jump(0);
      } else {
        opacity.set(0);
      }
      shown.current = false;
      goal.current = undefined;
      return;
    }
    const last = goal.current;
    if (reduced || !shown.current) {
      swell.jump(0);
      x.jump(stop.x);
      y.jump(stop.y);
      width.jump(stop.width);
      syncOptics();
    } else {
      if (last?.x !== stop.x) {
        x.set(stop.x);
      }
      if (last?.y !== stop.y) {
        y.set(stop.y);
      }
      if (last?.width !== stop.width) {
        width.set(stop.width);
      }
      queueOptics();
    }
    if (!shown.current) {
      if (reduced) {
        opacity.jump(1);
      } else {
        opacity.set(1);
      }
    }
    shown.current = true;
    goal.current = stop;
  }, [
    current,
    opacity,
    queueOptics,
    reduced,
    restingLens,
    swell,
    syncOptics,
    width,
    x,
    y,
  ]);

  useEffect(() => {
    const list = host.current;
    if (!list) {
      return;
    }
    const refresh = () => {
      const area = list.getBoundingClientRect();
      apertureBounds.current = { height: area.height, width: area.width };
      rows.current = Array.from(list.children).flatMap((element) => {
        const key = element.getAttribute("data-prism-row");
        const label = element.querySelector("[data-prism-label]");
        if (!(key && label)) {
          return [];
        }
        const line = element.getBoundingClientRect();
        const text = label.getBoundingClientRect();
        return [
          {
            key,
            width: Math.min(area.width + 12, Math.max(54, text.width + 30)),
            x: text.left - area.left - 15,
            y: line.top - area.top + line.height / 2,
          },
        ];
      });
      measure();
    };
    const observer = new ResizeObserver(refresh);
    if (items.length) {
      observer.observe(list);
      for (const text of list.querySelectorAll("[data-prism-label]")) {
        observer.observe(text);
      }
    }
    refresh();
    return () => observer.disconnect();
  }, [items, measure]);

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: the wrapper only clears a decorative effect; the links and buttons handle interaction.
    <nav
      {...props}
      className={cn("relative isolate min-w-0", className)}
      ref={ref}
      onPointerMove={(event) => {
        props.onPointerMove?.(event);
        const list = host.current;
        if (
          !(
            list &&
            (event.pointerType === "mouse" || event.pointerType === "pen")
          )
        ) {
          return;
        }
        target.current.pointer =
          event.clientY - list.getBoundingClientRect().top;
        target.current.settled = false;
        measure();
        clearTimeout(settleTimer.current);
        if (!reduced) {
          settleTimer.current = setTimeout(() => {
            target.current.settled = true;
            measure();
          }, settleDelay);
        }
      }}
      onPointerLeave={(event) => {
        props.onPointerLeave?.(event);
        clearTimeout(settleTimer.current);
        target.current.pointer = undefined;
        measure();
      }}
      onBlur={(event) => {
        props.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) {
          target.current.focus = undefined;
          measure();
        }
      }}
    >
      <ul className="m-0 list-none p-0" ref={host}>
        {items.map((item) => {
          const active = item.value === current;
          const style = cn(
            row,
            "focus-ring state-transition w-fit max-w-full rounded-lg outline-none",
            active
              ? "font-medium text-foreground"
              : "text-muted-foreground hover:text-foreground",
          );
          const text = (
            <span className="truncate" data-prism-label="">
              {item.label}
            </span>
          );
          return (
            // biome-ignore lint/a11y/noNoninteractiveElementInteractions: tracking the row only positions the decorative lens.
            <li
              key={item.value}
              data-prism-row={item.value}
              onFocus={(event) => {
                if (event.target.matches(":focus-visible")) {
                  clearTimeout(settleTimer.current);
                  target.current.pointer = undefined;
                }
                target.current.focus = item.value;
                measure();
              }}
            >
              {item.href ? (
                <a
                  aria-current={active ? "page" : undefined}
                  className={style}
                  href={item.href}
                  onClick={() => onSelect?.(item.value)}
                >
                  {text}
                </a>
              ) : (
                <button
                  aria-pressed={active}
                  className={style}
                  type="button"
                  onClick={() => onSelect?.(item.value)}
                >
                  {text}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
        style={{ opacity }}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible text-foreground"
          focusable="false"
        >
          <defs>
            <linearGradient id={`${id}-rim`} x1="0" x2="95%" y1="0" y2="100%">
              <stop stopColor="currentColor" stopOpacity=".5" />
              <stop offset=".36" stopColor="currentColor" stopOpacity=".11" />
              <stop offset=".72" stopColor="currentColor" stopOpacity=".055" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".3" />
            </linearGradient>
            <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="100%">
              <stop stopColor="currentColor" stopOpacity=".12" />
              <stop offset=".43" stopColor="currentColor" stopOpacity=".038" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".072" />
            </linearGradient>
            {map && !reduced ? (
              <filter
                id={`${id}-refraction`}
                colorInterpolationFilters="sRGB"
                x="-35%"
                y="-20%"
                width="170%"
                height="140%"
              >
                <motion.feImage
                  href={map}
                  x={lensX}
                  y={lensY}
                  width={lensWidth}
                  height={lensHeight}
                  preserveAspectRatio="none"
                  result="glass"
                />
                <motion.feDisplacementMap
                  in="SourceGraphic"
                  in2="glass"
                  scale={dispersion}
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            ) : null}
          </defs>
        </svg>
        <motion.div
          className="absolute inset-0 bg-card/95"
          style={{ clipPath: clip }}
          data-prism-aperture=""
        >
          <motion.ul
            className="m-0 list-none p-0 text-foreground"
            style={{
              filter: map && !reduced ? `url(#${id}-refraction)` : undefined,
              scale: reduced || map ? 1 : 1.12,
              transformOrigin: origin,
            }}
          >
            {items.map((item) => (
              <li
                className={cn(row, current === item.value && "font-medium")}
                key={item.value}
              >
                <span className="truncate">{item.label}</span>
              </li>
            ))}
          </motion.ul>
        </motion.div>
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible text-foreground"
          focusable="false"
        >
          <motion.rect
            fill={`url(#${id}-fill)`}
            stroke={`url(#${id}-rim)`}
            x={lensX}
            y={lensY}
            width={lensWidth}
            height={lensHeight}
            rx={radius}
            className="drop-shadow-sm"
          />
        </svg>
      </motion.div>
    </nav>
  );
}
