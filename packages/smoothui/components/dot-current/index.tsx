"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type RefObject,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";

interface Point {
  x: number;
  y: number;
}
interface Wave extends Point {
  started: number;
}

export interface DotCurrentProps extends ComponentPropsWithRef<"div"> {
  /** Resting drift of the faint patches, independent of pointer input. */
  ambient?: boolean;
  /** Radius of the pointer reveal, in CSS pixels. */
  influence?: number;
  /** Observe a containing surface without adding an overlay button to it. */
  interactionRef?: RefObject<HTMLElement | null>;
  interactive?: boolean;
  /** Approximate distance between dots in CSS pixels. */
  spacing?: number;
  /** Accessible name of the full-surface ripple trigger. */
  waveLabel?: string;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const WAVE_LIFE = 880;

function subscribeToMotion(listener: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

const readMotionPreference = () => window.matchMedia(REDUCED_MOTION).matches;
const bell = (v: number) => Math.exp(-v * v);

function sampleWaves(
  waves: readonly Wave[],
  x: number,
  y: number,
  time: number,
  maximumRadius: number,
) {
  let flash = 0;
  let dx = 0;
  let dy = 0;
  for (const wave of waves) {
    const age = Math.max(0, (time - wave.started) / WAVE_LIFE);
    const distance = Math.hypot(x - wave.x, y - wave.y);
    const ringRadius = maximumRadius * (1 - (1 - age) ** 2.2);
    const ring = bell((distance - ringRadius) / (18 + 14 * age));
    const energy =
      (1 - age) ** 1.8 *
      (0.62 * ring + 0.48 * bell(distance / 25) * bell(age / 0.17));
    flash += energy;
    if (distance > 0.1) {
      dx += ((x - wave.x) / distance) * ring * (1 - age) * 1.8;
      dy += ((y - wave.y) / distance) * ring * (1 - age) * 1.8;
    }
  }
  return { dx, dy, flash };
}

export default function DotCurrent({
  ambient = true,
  children,
  className,
  influence = 145,
  interactive = true,
  interactionRef,
  spacing = 20,
  waveLabel = "Send a ripple through the dots",
  ...props
}: DotCurrentProps) {
  const surface = useRef<HTMLCanvasElement>(null);
  const activate = useRef<(point: Point | null) => void>(() => undefined);
  const initialPreference = useReducedMotion();
  const reduced = useSyncExternalStore(
    subscribeToMotion,
    readMotionPreference,
    () => initialPreference ?? false,
  );

  useEffect(() => {
    const canvas = surface.current;
    const root = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && root && ctx)) {
      return;
    }

    const grid = Math.max(12, Math.min(42, spacing));
    const radius = Math.max(48, influence);
    const waves: Wave[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = false;
    let ink = "";
    let aim: Point | null = null;
    let cursor: Point | null = null;
    let hover = 0;
    let stamp = 0;
    let phase = 0;

    const advanceHover = (dt: number) => {
      if (aim) {
        cursor ??= { ...aim };
        const ease = 1 - Math.exp(-dt / 52);
        cursor.x += (aim.x - cursor.x) * ease;
        cursor.y += (aim.y - cursor.y) * ease;
      }
      hover += ((aim ? 1 : 0) - hover) * (1 - Math.exp(-dt / 105));
    };

    const draw = (time: number) => {
      frame = 0;
      const dt = stamp ? Math.min(32, time - stamp) : 16;
      stamp = time;
      if (ambient && !reduced) {
        phase += dt * 0.000_55;
      }
      while (waves[0] && time - waves[0].started > WAVE_LIFE) {
        waves.shift();
      }
      advanceHover(dt);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ink;
      const cx = width * (0.53 + 0.11 * Math.sin(phase));
      const cy = height * (0.4 + 0.14 * Math.cos(phase * 0.61));
      const otherX = width * (0.34 + 0.13 * Math.cos(phase * 0.72));
      const otherY = height * (0.69 + 0.11 * Math.sin(phase * 0.7));
      const originX = (width % grid) * 0.5;
      const originY = (height % grid) * 0.5;
      const maximumRadius = radius * 1.7;

      for (let y = originY; y < height; y += grid) {
        for (let x = originX; x < width; x += grid) {
          const fade = Math.max(
            0,
            1 -
              ((x - width / 2) / Math.max(1, width * 0.66)) ** 4 -
              ((y - height / 2) / Math.max(1, height * 0.56)) ** 4,
          );
          const drift =
            0.2 * bell((x - cx) / (radius * 1.5)) * bell((y - cy) / radius) +
            0.13 *
              bell((x - otherX) / (radius * 1.4)) *
              bell((y - otherY) / (radius * 0.8));
          const lit =
            cursor && hover > 0.005
              ? 0.43 *
                hover *
                bell(Math.hypot(x - cursor.x, y - cursor.y) / (radius * 0.64))
              : 0;
          const { flash, dx, dy } = sampleWaves(
            waves,
            x,
            y,
            time,
            maximumRadius,
          );
          const alpha = drift * fade * (1 - hover * 0.55) + lit + flash;
          if (alpha < 0.025) {
            continue;
          }
          const r = 0.45 + Math.min(0.9, alpha * 1.08);
          ctx.globalAlpha = Math.min(0.75, alpha);
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      const travelling =
        aim && cursor && Math.hypot(aim.x - cursor.x, aim.y - cursor.y) > 0.5;
      if (
        !reduced &&
        (ambient ||
          travelling ||
          waves.length ||
          Math.abs(hover - Number(Boolean(aim))) > 0.01)
      ) {
        queue();
      } else {
        stamp = 0;
      }
    };
    function queue() {
      if (!frame && visible && !document.hidden) {
        frame = requestAnimationFrame(draw);
      }
    }
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!(width && height)) {
        return;
      }
      const ratio = Math.min(2, window.devicePixelRatio || 1, 2000 / width);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(
        canvas.width / width,
        0,
        0,
        canvas.height / height,
        0,
        0,
      );
      queue();
    };
    const position = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      stamp = 0;
    };
    const updateInk = () => {
      ink = getComputedStyle(canvas).color;
      queue();
    };
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        queue();
      } else {
        stop();
      }
    });
    const dimensions = new ResizeObserver(resize);
    const theme = new MutationObserver(updateInk);
    theme.observe(document.documentElement, {
      attributeFilter: ["class", "style", "data-theme"],
      attributes: true,
    });
    updateInk();
    observer.observe(root);
    dimensions.observe(root);
    const input = interactionRef?.current ?? root;
    const containsPoint = ({ x, y }: Point) =>
      x >= 0 && y >= 0 && x < width && y < height;
    input.addEventListener(
      "pointermove",
      (event) => {
        if (interactive && !reduced && event.pointerType !== "touch") {
          const point = position(event);
          aim = containsPoint(point) ? point : null;
          queue();
        }
      },
      options,
    );
    const leave = () => {
      aim = null;
      queue();
    };
    input.addEventListener("pointerleave", leave, options);
    input.addEventListener("pointercancel", leave, options);
    if (interactionRef) {
      input.addEventListener(
        "click",
        (event) => {
          if (
            !event.detail ||
            (event.target instanceof Element &&
              event.target.closest("a, button, input, select, textarea"))
          ) {
            return;
          }
          const point = position(event);
          if (containsPoint(point)) {
            activate.current(point);
          }
        },
        options,
      );
    }
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden) {
          stop();
        } else {
          queue();
        }
      },
      options,
    );
    activate.current = (point) => {
      if (!(interactive && !reduced)) {
        return;
      }
      waves.push({
        ...(point ?? { x: width / 2, y: height / 2 }),
        started: performance.now(),
      });
      if (waves.length > 6) {
        waves.shift();
      }
      queue();
    };
    return () => {
      activate.current = () => undefined;
      listeners.abort();
      observer.disconnect();
      dimensions.disconnect();
      theme.disconnect();
      stop();
    };
  }, [ambient, influence, interactionRef, interactive, reduced, spacing]);

  return (
    <div
      {...props}
      className={cn(
        "relative isolate overflow-hidden text-foreground",
        className,
      )}
    >
      <canvas
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
        ref={surface}
      />
      {interactive && !reduced && !interactionRef ? (
        <button
          aria-label={waveLabel}
          className="focus-ring absolute inset-0 touch-pan-y outline-none focus-visible:ring-inset"
          type="button"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            activate.current(
              event.detail
                ? { x: event.clientX - rect.left, y: event.clientY - rect.top }
                : null,
            );
          }}
        />
      ) : null}
      {children}
    </div>
  );
}
