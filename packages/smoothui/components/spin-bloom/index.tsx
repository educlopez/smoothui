"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useEffect, useId, useRef } from "react";
export type SpinBloomProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & { petals?: number };
const layers = Array.from({ length: 24 }, (_, i) => 24 - i);
const bands = Array.from({ length: 36 }, (_, i) => i * 7);
function outline(count: number) {
  const step = (2 * Math.PI) / count;
  const xy = (angle: number, r: number) =>
    [130 + Math.sin(angle) * r, 130 - Math.cos(angle) * r]
      .map((v) => v.toFixed(3))
      .join(" ");
  let d = `M${xy(0, 83)}`;
  for (let i = 0; i < count; i++) {
    const a = i * step;
    d +=
      " C" +
      xy(a + step * 0.23, 132) +
      " " +
      xy(a + step * 0.77, 132) +
      " " +
      xy(a + step, 83);
  }
  return `${d} Z`;
}
export default function SpinBloom({
  className,
  petals = 12,
  onClick,
  onPointerDown,
  onPointerMove,
  onLostPointerCapture,
  ...props
}: SpinBloomProps) {
  const reduced = useReducedMotion(),
    id = useId(),
    path = outline(Math.min(24, Math.max(4, Math.round(petals))));
  const rotor = useRef<SVGGElement>(null),
    strips = useRef<SVGGElement>(null);
  const drag = useRef({
    a: 0,
    active: false,
    frame: 0,
    last: 0,
    moved: false,
    speed: 0,
    x: 0,
    y: 0,
  });
  useEffect(() => {
    const state = drag.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);
  const state = drag.current;
  function paint() {
    rotor.current?.setAttribute("transform", `rotate(${state.a} 130 130)`);
    const power = reduced ? 0 : Math.min(1, Math.abs(state.speed) / 8);
    if (strips.current) {
      strips.current.style.opacity = String(Math.min(1, power * 1.6));
      const phase = Math.floor(state.a / 11);
      Array.from(strips.current.children).forEach((el, i) => {
        const wave = Math.sin(i * 81.3 + phase);
        const shift = power * (36 * wave + 18 * Math.sin(i + state.a * 0.065));
        el.setAttribute("transform", `translate(${shift} 0)`);
        el.setAttribute("opacity", Math.abs(wave) < power * 0.9 ? "1" : "0");
      });
    }
  }
  function coast() {
    cancelAnimationFrame(state.frame);
    let last = performance.now();
    function tick(now: number) {
      const dt = Math.max(0.1, Math.min(3, (now - last) / 16.67));
      last = now;
      state.a += state.speed * dt;
      state.speed *= 0.969 ** dt;
      if (Math.abs(state.speed) > 0.025) {
        state.frame = requestAnimationFrame(tick);
      } else {
        state.speed = 0;
      }
      paint();
    }
    state.frame = requestAnimationFrame(tick);
  }
  return (
    <button
      aria-label="Spin flower"
      {...props}
      type="button"
      className={cn(
        "focus-ring aspect-square w-72 max-w-full cursor-grab touch-none select-none rounded-full text-brand outline-none enabled:active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.currentTarget.disabled) {
          return;
        }
        if (e.defaultPrevented || !e.isPrimary || e.button !== 0) {
          return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        cancelAnimationFrame(state.frame);
        Object.assign(state, {
          active: true,
          last: e.timeStamp,
          moved: false,
          speed: 0,
          x: e.clientX,
          y: e.clientY,
        });
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (e.currentTarget.disabled || e.defaultPrevented) {
          return;
        }
        if (!(state.active && e.currentTarget.hasPointerCapture(e.pointerId))) {
          return;
        }
        const box = e.currentTarget.getBoundingClientRect(),
          x = box.left + box.width / 2,
          y = box.top + box.height / 2;
        const diff =
          Math.atan2(e.clientY - y, e.clientX - x) -
          Math.atan2(state.y - y, state.x - x);
        const delta = Math.max(
          -20,
          Math.min(
            20,
            (Math.atan2(Math.sin(diff), Math.cos(diff)) * 180) / Math.PI,
          ),
        );
        state.speed =
          0.55 * state.speed +
          (0.45 * delta * 16) / Math.max(10, e.timeStamp - state.last);
        state.a += delta;
        state.last = e.timeStamp;
        state.x = e.clientX;
        state.y = e.clientY;
        state.moved ||= Math.abs(delta) > 0.4;
        paint();
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        state.active = false;
        if (!reduced) {
          if (e.timeStamp - state.last > 90) {
            state.speed = 0;
          }
          coast();
        }
      }}
      onClick={(e) => {
        if (state.moved && e.detail) {
          state.moved = false;
          return;
        }
        onClick?.(e);
        if (e.defaultPrevented) {
          return;
        }
        if (reduced) {
          state.a += 15;
          paint();
        } else {
          state.speed = 15;
          coast();
        }
      }}
    >
      <svg
        className="pointer-events-none size-full overflow-visible"
        style={{
          color: "oklch(from currentColor calc(l + 0.1) c calc(h - 8))",
        }}
        aria-hidden="true"
        viewBox="-10 -6 280 280"
      >
        <defs>
          <path id={`${id}p`} d={path} />
          <linearGradient id={`${id}g`} x2=".3" y2="1">
            <stop stopColor="var(--color-on-brand)" stopOpacity=".22" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".04" />
          </linearGradient>
          <g id={`${id}r`} ref={rotor}>
            <use href={`#${id}p`} />
          </g>
        </defs>
        {layers.map((i) => (
          <use
            key={i}
            href={`#${id}r`}
            fill="currentColor"
            style={{
              filter: `brightness(${1 - i * 0.012}) saturate(1.7) hue-rotate(${i * 0.65}deg)`,
            }}
            x={-i * 0.53}
            y={i * 0.75}
          />
        ))}
        <use href={`#${id}r`} fill="currentColor" />
        <use
          href={`#${id}r`}
          fill={`url(#${id}g)`}
          stroke="var(--color-on-brand)"
          strokeOpacity=".22"
          strokeWidth="1.1"
        />
        <g ref={strips} opacity="0">
          {bands.map((y, i) => (
            <g key={y}>
              <clipPath id={`${id}s${y}`}>
                <rect
                  x="-45"
                  width="370"
                  y={y}
                  height={i % 4 === 0 ? 2 : 7.5}
                />
              </clipPath>
              <g clipPath={`url(#${id}s${y})`}>
                <use href={`#${id}r`} x="-11" fill="var(--color-brand)" />
                <use href={`#${id}r`} x="9" fill="var(--color-warning)" />
                <use
                  href={`#${id}r`}
                  fill="currentColor"
                  style={{
                    filter: `hue-rotate(${(i % 8) * 32}deg) saturate(2)`,
                  }}
                />
              </g>
            </g>
          ))}
        </g>
      </svg>
    </button>
  );
}
