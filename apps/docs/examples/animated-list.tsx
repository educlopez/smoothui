"use client";

import AnimatedList from "@repo/smoothui/components/animated-list";
import Image from "next/image";
import { useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

const activity = [
  {
    avatar: "studio-side",
    id: "layout",
    message: "shared the layout",
    person: "Alex",
  },
  {
    avatar: "field-profile",
    id: "motion",
    message: "reviewed the motion pass",
    person: "Sam",
  },
  {
    avatar: "studio-front",
    id: "copy",
    message: "updated the release notes",
    person: "Morgan",
  },
  {
    avatar: "studio-side",
    id: "preview",
    message: "published a preview",
    person: "Alex",
  },
  {
    avatar: "field-profile",
    id: "qa",
    message: "approved the preview",
    person: "Sam",
  },
];

const items = activity.map(({ id, avatar, person, message }) => ({
  content: (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
      <Image
        alt=""
        className="size-8 shrink-0 rounded-full object-cover"
        height={32}
        src={`/examples/portraits/${avatar}.webp`}
        width={32}
      />
      <p className="text-sm leading-snug">
        <span className="font-medium text-foreground">{person}</span>{" "}
        <span className="text-muted-foreground">{message}</span>
      </p>
    </div>
  ),
  id,
}));

export default function AnimatedListDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className="relative grid h-76 w-full place-items-center">
      <AnimatedList
        className="w-full max-w-[20rem]"
        feed
        feedInterval={1450}
        initialVisible={2}
        items={items}
        key={run}
        maxVisible={3}
        pauseOnHover
      />
      <DemoOptionsPanel>
        <DemoOptionButton onClick={() => setRun((value) => value + 1)}>
          Replay feed
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
