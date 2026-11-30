"use client";

import ContentSkeleton from "@repo/smoothui/components/content-skeleton";
import { Camera } from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

const LOADING_MS = 1250;

export default function ContentSkeletonDemo() {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const [pending, setPending] = useState(true);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!inView || reduceMotion || manual || !pending) {
      return;
    }
    const timeout = window.setTimeout(() => setPending(false), LOADING_MS);
    return () => window.clearTimeout(timeout);
  }, [inView, manual, pending, reduceMotion]);

  return (
    <div
      className="w-full max-w-xs motion-reduce:[&_.animate-pulse]:animate-none"
      ref={stage}
    >
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
        <ContentSkeleton className="shrink-0 rounded-full" loading={pending}>
          <div className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
            <Camera aria-hidden="true" className="size-5" />
          </div>
        </ContentSkeleton>
        <div className="min-w-0 space-y-1.5">
          <ContentSkeleton className="rounded-md" loading={pending}>
            <p className="font-semibold text-base text-foreground">
              Field Notes
            </p>
          </ContentSkeleton>
          <ContentSkeleton className="w-fit rounded-md" loading={pending}>
            <p className="text-muted-foreground text-sm">Photography journal</p>
          </ContentSkeleton>
        </div>
      </div>
      <DemoOptionsPanel>
        <DemoOptionButton
          onClick={() => {
            setManual(true);
            setPending((value) => !value);
          }}
        >
          {pending ? "Show content" : "Show skeleton"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
