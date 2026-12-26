"use client";

import type { PinnedListItem } from "@repo/smoothui/components/pinned-list";
import PinnedList from "@repo/smoothui/components/pinned-list";

import {
  FileText,
  GitPullRequest,
  Megaphone,
  MessageCircle,
  Rocket,
  Star,
  SwatchBook,
  Users,
} from "lucide-react";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

export const fullCanvas = true;

const MAX_PINNED = 4;

const ITEMS: PinnedListItem[] = [
  {
    icon: <MessageCircle className="size-4" />,
    id: "conv-nadia",
    meta: "“Numbers are in — they look good.”",
    title: "Nadia Ferreira",
  },
  {
    icon: <Rocket className="size-4" />,
    id: "team-launch",
    meta: "8 members · active now",
    title: "Launch War Room",
  },
  {
    icon: <FileText className="size-4" />,
    id: "doc-roadmap",
    meta: "Edited yesterday by Hiro",
    title: "Q3 Roadmap Draft",
  },
  {
    icon: <GitPullRequest className="size-4" />,
    id: "pr-registry",
    meta: "#482 · 2 approvals, 1 change requested",
    title: "feat: registry bundling",
  },
  {
    icon: <SwatchBook aria-hidden="true" className="size-4" />,
    id: "design-tokens",
    meta: "3 new comments",
    title: "Design tokens · v4",
  },
  {
    icon: <Star className="size-4" />,
    id: "conv-hiro",
    meta: "“Shipping the fix tonight.”",
    title: "Hiro Tanaka",
  },
  {
    icon: <Users className="size-4" />,
    id: "team-support",
    meta: "12 members · 4 unread",
    title: "Customer Support",
  },
  {
    icon: <Megaphone className="size-4" />,
    id: "chan-announcements",
    meta: "Last post 3h ago",
    title: "Announcements",
  },
];

const DEFAULT_PINNED = ["conv-nadia", "team-launch", "doc-roadmap"];

export default function PinnedListDemo() {
  const [pinned, setPinned] = useState<string[]>(DEFAULT_PINNED);

  return (
    <div className="relative in-[#poster-root]:mx-auto flex h-[var(--demo-stage-height,100dvh)] in-[#poster-root]:h-80 w-full in-[#poster-root]:max-w-xl flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-2">
        <h2 className="font-semibold text-foreground">Inbox</h2>
        <span className="text-muted-foreground text-xs tabular-nums">
          {pinned.length} / {MAX_PINNED} pinned
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-14">
        <PinnedList
          className="mx-auto max-w-xl"
          emptyPinnedMessage="Nothing pinned yet"
          items={ITEMS}
          label="Inbox items"
          maxPinned={MAX_PINNED}
          onPinnedChange={setPinned}
          pinnedIds={pinned}
          showDivider
        />
      </div>
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setPinned(DEFAULT_PINNED)}>
          Reset pins
        </DemoOptionButton>
        <DemoOptionButton
          disabled={pinned.length === 0}
          onClick={() => setPinned([])}
        >
          Unpin all
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
