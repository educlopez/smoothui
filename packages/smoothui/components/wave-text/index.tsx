"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useRef } from "react";
import {
  DURATION_INSTANT,
  EASE_IN_OUT,
  useLoopInView,
} from "../../lib/animation";

export interface WaveTextProps {
  amplitude?: number;
  children: string;
  className?: string;
  duration?: number;
  staggerDelay?: number;
}

const WHITESPACE = /(\s+)/u;
const GAP = /^\s+$/u;
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

const graphemes = (chunk: string) =>
  segmenter
    ? Array.from(segmenter.segment(chunk), (item) => item.segment)
    : [...chunk];

const tokenize = (text: string) => {
  let index = 0;
  let cursor = 0;
  return text
    .split(WHITESPACE)
    .filter(Boolean)
    .map((chunk) => {
      const key = cursor;
      cursor += chunk.length;
      return {
        key,
        letters: GAP.test(chunk)
          ? null
          : graphemes(chunk).map((value) => ({ index: index++, value })),
        value: chunk,
      };
    });
};

export default function WaveText({
  children,
  amplitude = 8,
  duration = 1.2,
  staggerDelay = 0.05,
  className,
}: WaveTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useLoopInView(ref);
  const playing = inView && !reduce;
  const tokens = useMemo(() => tokenize(children), [children]);

  return (
    <span className={cn("inline-block max-w-full", className)} ref={ref}>
      <span className="sr-only whitespace-pre-wrap motion-reduce:not-sr-only">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="whitespace-pre-wrap motion-reduce:hidden"
      >
        {tokens.map(({ key, value, letters }) =>
          letters === null ? (
            <span key={key}>{value}</span>
          ) : (
            <span className="inline-block whitespace-nowrap" key={key}>
              {letters.map((letter) => (
                <motion.span
                  animate={
                    playing
                      ? { y: [0, -amplitude, 0, amplitude * 0.24, 0] }
                      : { y: 0 }
                  }
                  className="inline-block"
                  initial={false}
                  key={letter.index}
                  transition={
                    playing
                      ? {
                          delay: Math.min(letter.index * staggerDelay, 0.6),
                          duration,
                          ease: EASE_IN_OUT,
                          repeat: Number.POSITIVE_INFINITY,
                          repeatDelay: 0.55,
                          times: [0, 0.3, 0.58, 0.77, 1],
                        }
                      : DURATION_INSTANT
                  }
                >
                  {letter.value}
                </motion.span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
