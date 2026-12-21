"use client";

import { SectionHeader } from "@docs/components/landing/section-header";
import AuroraCurtain from "@repo/smoothui/components/aurora-curtain";
import Avatar, { AvatarGroup } from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import Scrubber from "@repo/smoothui/components/scrubber";
import { useHydrationSafeReducedMotion } from "@repo/smoothui/lib/hydration-motion";
import { useInView } from "motion/react";
import Link from "next/link";
import {
  IconArrowUpRightFill24,
  IconRefresh2Fill24,
} from "nucleo-core-fill-24";
import { useCallback, useRef, useState } from "react";
import { AgentConversation } from "./agent-conversation";

const AGENTS = [
  { alt: "Claude", src: "/brand/agents/claude.png" },
  { alt: "Cursor", src: "/brand/agents/cursor.png" },
  { alt: "OpenCode", src: "/brand/agents/opencode.png" },
];
const COLORS = [
  "var(--color-brand)",
  "var(--color-brand-light)",
  "var(--color-brand-lighter)",
];

export function AISection() {
  const [speed, setSpeed] = useState(0.55);
  const [intensity, setIntensity] = useState(0.82);
  const [bands, setBands] = useState(4);
  const workflow = useRef<HTMLDivElement>(null);
  const started = useInView(workflow, { amount: 0.45, once: true });
  const reduced = useHydrationSafeReducedMotion();
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState(false);
  const finish = useCallback(() => setReady(true), []);

  return (
    <section
      className="relative bg-background px-8 py-20 md:py-28"
      id="mcp-preview"
    >
      <div>
        <div className="grid items-end gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <SectionHeader
            align="left"
            title="From an agent prompt to a working hero."
          />
          <p className="max-w-md text-pretty text-muted-foreground leading-relaxed md:justify-self-end">
            The shadcn MCP server lets your coding assistant find and install
            SmoothUI components. Drag the controls to tune the live preview.
          </p>
        </div>
        <div className="mt-9 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-6">
          <div
            className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card"
            data-mcp-workflow=""
            ref={workflow}
          >
            <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-border border-b px-5 sm:px-6">
              <span className="font-medium text-sm">Agent demo</span>
              <AvatarGroup
                aria-label="Example coding agents"
                className="shrink-0 -space-x-1"
                size="md"
              >
                {AGENTS.map(({ alt, src }) => (
                  <Avatar
                    alt={alt}
                    className="overflow-hidden rounded-full bg-card ring-card [&_img]:scale-125"
                    fallback={alt.slice(0, 1)}
                    key={src}
                    src={src}
                  />
                ))}
              </AvatarGroup>
            </div>
            <AgentConversation
              key={run}
              started={started}
              onComplete={finish}
            />
            <div className="flex min-h-14 items-center justify-between border-border border-t px-5 sm:px-6">
              <Link
                className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-md font-medium text-sm outline-none hover:underline"
                href="/docs/guides/mcp"
              >
                Set up MCP
                <IconArrowUpRightFill24 aria-hidden className="size-4" />
              </Link>
              {!reduced && (
                <button
                  type="button"
                  className="focus-ring state-transition flex min-h-10 items-center gap-1.5 rounded-md px-2 text-muted-foreground text-sm outline-none hover:text-foreground"
                  onClick={() => {
                    setReady(false);
                    setRun((n) => n + 1);
                  }}
                >
                  <IconRefresh2Fill24 aria-hidden className="size-3.5" />
                  Replay
                </button>
              )}
            </div>
          </div>
          <div
            className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card"
            data-mcp-live-preview=""
          >
            <div className="relative isolate flex min-h-66 flex-1 flex-col justify-between overflow-hidden border-border border-b p-5 sm:min-h-76 sm:p-7">
              <div
                aria-hidden
                data-landing-material="aurora-curtain"
                className="pointer-events-none absolute inset-0 -z-10 motion-safe:transition-opacity motion-safe:duration-300"
                style={{ opacity: ready || reduced ? 1 : 0 }}
              >
                <AuroraCurtain
                  bands={bands}
                  className="size-full bg-background"
                  colors={COLORS}
                  intensity={intensity}
                  noise={0.18}
                  speed={speed}
                />
                <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-background/25" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold text-sm">
                  <span
                    aria-hidden
                    className="mask-[url(/logomark-smoothui.svg)] mask-contain mask-center mask-no-repeat size-4 shrink-0 bg-foreground"
                  />
                  Studio
                </span>
                <Badge variant="outline">Live preview</Badge>
              </div>
              <div className="max-w-sm">
                <p className="text-balance font-allo-display font-medium text-4xl leading-[1.04] tracking-tight">
                  Give your launch a little light.
                </p>
              </div>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-3">
              {[
                {
                  label: "Bands",
                  max: 8,
                  min: 1,
                  set: setBands,
                  step: 1,
                  value: bands,
                },
                {
                  label: "Intensity",
                  max: 1,
                  min: 0.1,
                  set: setIntensity,
                  step: 0.01,
                  value: intensity,
                },
                {
                  label: "Speed",
                  max: 2,
                  min: 0,
                  set: setSpeed,
                  step: 0.05,
                  value: speed,
                },
              ].map(({ label, value, min, max, step, set }) => (
                <Scrubber
                  className="min-w-0"
                  decimals={step === 1 ? 0 : 2}
                  key={label}
                  label={label}
                  max={max}
                  min={min}
                  onValueChange={set}
                  step={step}
                  value={value}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
