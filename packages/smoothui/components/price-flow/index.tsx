"use client";

import { cn } from "@repo/smoothui-utils";
import { useLayoutEffect, useRef, useState } from "react";
import { DURATION, EASE_OUT } from "../../lib/animation";

const STAGGER_DELAY = 35;
const DIGIT = /^\d$/;

export interface PriceFlowProps {
  className?: string;
  /** Number to display and roll to. */
  value: number;
}

const format = (value: number) =>
  value.toString().padStart(value < 0 ? 1 : 2, "0");

export default function PriceFlow({ value, className }: PriceFlowProps) {
  const [values, setValues] = useState({ current: value, previous: value });
  if (value !== values.current) {
    setValues({ current: value, previous: values.current });
  }
  const stage = useRef<HTMLSpanElement>(null);
  const current = format(value);
  const previous = format(values.previous).padStart(current.length, " ");
  const offset = Math.max(0, previous.length - current.length);

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (value === values.previous || media.matches || !stage.current) {
      return;
    }
    const direction = value > values.previous ? 1 : -1;
    const animations = Array.from(
      stage.current.querySelectorAll<HTMLElement>("[data-roll]"),
    )
      .filter((element) => typeof element.animate === "function")
      .map((element, index) => {
        const incoming = element.dataset.roll === "in";
        const hidden = {
          opacity: 0,
          transform: `translateY(${direction * (incoming ? 100 : -100)}%)`,
        };
        const visible = { opacity: 1, transform: "translateY(0)" };
        return element.animate(
          incoming ? [hidden, visible] : [visible, hidden],
          {
            delay: Math.min(Math.floor(index / 2) * STAGGER_DELAY, 105),
            duration: DURATION.default * 1000,
            easing: `cubic-bezier(${EASE_OUT.join(",")})`,
            fill: "backwards",
          },
        );
      });
    const cancel = () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
    media.addEventListener("change", cancel);
    return () => {
      media.removeEventListener("change", cancel);
      cancel();
    };
  }, [value, values.previous]);

  return (
    <span
      className={cn(
        "relative inline-flex items-center tabular-nums",
        className,
      )}
    >
      <span className="sr-only">{current}</span>
      <span aria-hidden="true" className="inline-flex" ref={stage}>
        {Array.from(current, (char, index) => {
          const old = previous[index + offset];
          const roll = old !== char && DIGIT.test(char);
          return (
            <span
              className="relative inline-grid overflow-hidden"
              // biome-ignore lint/suspicious/noArrayIndexKey: slots track position, not character identity
              key={current.length - index}
            >
              {roll && DIGIT.test(old) ? (
                <span className="absolute inset-0 opacity-0" data-roll="out">
                  {old}
                </span>
              ) : null}
              <span data-roll={roll ? "in" : undefined}>{char}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
