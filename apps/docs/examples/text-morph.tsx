"use client";

import TextMorph from "@repo/smoothui/components/text-morph";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

const WORDS: readonly string[] = [
  "Queued",
  "Building",
  "Deploying",
  "Deployed",
];
const OPTIONS = WORDS.map((value) => ({ label: value, value }));

export default function TextMorphDemo() {
  const root = useRef<HTMLDivElement>(null);
  const visible = useInView(root, { amount: 0.65 });
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const word = WORDS[index] ?? "Queued";

  useEffect(() => {
    if (!visible || reduceMotion || !playing || index === WORDS.length - 1) {
      return;
    }
    const timeout = window.setTimeout(() => setIndex(index + 1), 780);
    return () => window.clearTimeout(timeout);
  }, [index, playing, reduceMotion, visible]);

  return (
    <div className="grid min-h-56 w-full place-items-center" ref={root}>
      <TextMorph
        as="p"
        className="font-allo-display font-semibold text-5xl text-foreground tracking-tight sm:text-6xl"
        text={word}
      />
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="State"
          onChange={(event) => {
            const next = WORDS.indexOf(event.currentTarget.value);
            if (next >= 0) {
              setPlaying(false);
              setIndex(next);
            }
          }}
          options={OPTIONS}
          value={word}
        />
        <DemoOptionButton
          onClick={() => {
            setIndex(reduceMotion ? (index + 1) % WORDS.length : 0);
            setPlaying(true);
          }}
        >
          {reduceMotion ? "Next state" : "Replay"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
