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
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <span
          aria-hidden="true"
          className={
            index === WORDS.length - 1
              ? "size-2 rounded-full bg-success"
              : "size-2 rounded-full bg-brand"
          }
        />
        <div className="grid">
          <span className="font-mono text-muted-foreground text-xs">
            Production
          </span>
          <div className="grid font-allo-display font-semibold text-2xl text-foreground tracking-tight sm:text-3xl">
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1"
            >
              Deploying
            </span>
            <TextMorph
              as="span"
              className="col-start-1 row-start-1"
              text={word}
            />
          </div>
        </div>
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="State"
          onValueChange={(selectedValue) => {
            const next = WORDS.indexOf(selectedValue);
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
            setIndex(0);
            setPlaying(true);
          }}
        >
          Replay
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
