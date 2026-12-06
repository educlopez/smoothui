"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useRef } from "react";

const KEY_PREFIX_LENGTH = 3;

export interface ScrollRevealParagraphProps {
  className?: string;
  paragraph: string;
}

export default function ScrollRevealParagraph({
  paragraph,
  className = "",
}: ScrollRevealParagraphProps) {
  const container = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start 0.9", "start 0.25"],
    target: container,
  });

  const wordEntries = paragraph.split(" ").map((word, pos, all) => {
    const start = pos / all.length;
    const end = start + 1 / all.length;
    return {
      id: `word-${pos}-${word.slice(0, KEY_PREFIX_LENGTH)}`,
      range: [start, end] as [number, number],
      word,
    };
  });

  return (
    <p className={cn("text-lg leading-relaxed", className)} ref={container}>
      {wordEntries.map(({ id, range, word }) => (
        <Word key={id} progress={scrollYProgress} range={range}>
          {word}
        </Word>
      ))}
    </p>
  );
}

interface WordProps {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}

const Word = ({ children, progress, range }: WordProps) => {
  const shouldReduceMotion = useReducedMotion();
  const opacity = useTransform(
    progress,
    range,
    shouldReduceMotion ? [1, 1] : [0, 1]
  );

  return (
    <span className="relative mr-2 inline-block">
      {shouldReduceMotion ? null : (
        <span className="text-foreground/10">{children}</span>
      )}
      <motion.span
        className="absolute inset-0 text-foreground"
        style={{ opacity }}
      >
        {children}
      </motion.span>
    </span>
  );
};
