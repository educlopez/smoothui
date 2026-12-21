"use client";

import MotionSwitch, {
  switchPresets,
} from "@repo/smoothui/components/motion-switch";
import { cn } from "@repo/smoothui-utils";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Mail,
  MailOpen,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Preset = keyof typeof switchPresets;
const presets = Object.keys(switchPresets) as Preset[];
const scenes: Record<Preset, [React.ReactNode, React.ReactNode]> = {
  badge: ["9", "10"],
  banner: ["Offline", "Back online"],
  card: ["Mon, 14", "Tue, 15"],
  check: [
    <Plus key="add" aria-label="Add" />,
    <Check key="done" aria-label="Added" />,
  ],
  drum: ["49", "50"],
  flip: ["Question", "Answer"],
  fold: ["Details", "Summary"],
  hinge: [
    <Mail key="closed" aria-label="Unread" />,
    <MailOpen key="open" aria-label="Read" />,
  ],
  icon: [
    <Play key="play" aria-label="Play" />,
    <Pause key="pause" aria-label="Pause" />,
  ],
  menu: ["Sort by", "Newest first"],
  modal: ["Save draft?", "Draft saved"],
  page: ["Overview", "Activity"],
  panel: ["Inbox", "Thread"],
  pop: [
    <Heart key="empty" aria-label="Like" />,
    <Heart key="full" aria-label="Liked" className="fill-brand text-brand" />,
  ],
  reasoning: ["Reading files", "Reviewing edits"],
  sheet: ["Delivery", "Payment"],
  skeleton: [
    <span
      key="placeholder"
      role="img"
      aria-label="Loading"
      className="block h-6 w-32 rounded-md bg-muted"
    />,
    "Maya Chen",
  ],
  stack: ["Design", "Engineering"],
  stamp: ["Draft", "Approved"],
  status: ["Syncing", "Up to date"],
  tab: ["Monthly", "Yearly"],
  tilt: ["Light", "Dark"],
  toast: ["Copied", "Link shared"],
  zoom: ["Preview", "Full size"],
};
const control =
  "focus-ring state-transition grid size-10 place-items-center rounded-full bg-primary text-primary-foreground outline-none hover:bg-muted";
export function TransitionStudio() {
  const [preset, choose] = useState<Preset>("drum");
  const [step, setStep] = useState(0);
  const [reverse, setReverse] = useState(false);
  const move = (back: boolean) => {
    setReverse(back);
    setStep((n) => n + 1);
  };
  return (
    <section
      aria-label="Transition presets"
      className="not-prose mb-8 grid gap-4 rounded-2xl border border-border bg-card p-4 lg:grid-cols-2"
    >
      <div className="grid min-h-48 grid-rows-[1fr_auto] rounded-xl bg-background p-3">
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            className={control}
            aria-label="Play backward"
            onClick={() => move(true)}
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <MotionSwitch
            scene={step}
            reverse={reverse}
            preset={preset}
            aria-live="polite"
            className="min-w-0 flex-1 items-center justify-items-center overflow-hidden py-6 text-center font-semibold text-xl tabular-nums tracking-tight"
          >
            {scenes[preset][step % 2]}
          </MotionSwitch>
          <button
            type="button"
            className={control}
            aria-label="Play forward"
            onClick={() => move(false)}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <Link
          className="focus-ring justify-self-center rounded-md px-2 py-3 font-mono text-muted-foreground text-xs outline-none hover:text-foreground"
          href="/docs/components/motion-switch"
        >
          MotionSwitch · preset="{preset}"
        </Link>
      </div>
      <fieldset
        className="flex flex-wrap content-center gap-1"
        aria-label="Preset"
      >
        {presets.map((name) => (
          <button
            type="button"
            key={name}
            onClick={() => {
              choose(name);
              move(false);
            }}
            aria-pressed={preset === name}
            className={cn(
              "focus-ring state-transition min-h-10 rounded-lg px-3 text-sm capitalize outline-none",
              preset === name
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {name}
          </button>
        ))}
      </fieldset>
    </section>
  );
}
