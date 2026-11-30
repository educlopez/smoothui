"use client";

import type { SceneSlug } from "@docs/components/gallery/preview-scenes";
import { SongView } from "@docs/examples/portfolio-island/views";
import AIApproval from "@repo/smoothui/components/ai-approval";
import BreakableVinyl from "@repo/smoothui/components/breakable-vinyl";
import { StatusIsland } from "@repo/smoothui/components/dynamic-island";
import { Music2 } from "lucide-react";
import { useRef } from "react";
import { CaptureReady } from "./ready";

const SONG = {
  albumImageUrl: "/examples/dynamic-island/hybrid-theory.webp",
  artist: "Linkin Park",
  isPlaying: true,
  title: "In the End",
};

export function CaptureStage({ scene }: { scene: SceneSlug }) {
  const bounds = useRef<HTMLDivElement>(null);
  return (
    <div
      className="light relative isolate grid min-h-dvh w-full place-items-center overflow-hidden bg-muted"
      data-clip-stage=""
    >
      <style>{"nextjs-portal { display: none !important }"}</style>
      <CaptureReady />
      {scene === "dynamic-island" && (
        <StatusIsland
          className="scale-125"
          detail={<SongView song={SONG} />}
          label="Now playing"
          pill={
            <span className="flex items-center gap-2 px-3 py-1.5">
              <Music2 aria-hidden="true" size={14} />
              <span className="text-xs">Now playing</span>
            </span>
          }
          sceneKey="spotify"
        />
      )}
      {scene === "breakable-vinyl" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-14"
            ref={bounds}
          />
          <BreakableVinyl
            alt="Hybrid Theory"
            boundsRef={bounds}
            className="w-28 -translate-x-12"
            cover="/examples/dynamic-island/hybrid-theory.webp"
            turn={-9}
          />
        </>
      )}
      {scene === "ai-approval" && (
        <div className="w-[288px]">
          <AIApproval
            options={[
              { id: "approve", label: "Approve draft" },
              { id: "revise", label: "Request changes" },
            ]}
            question="Send the update to the team?"
          >
            The agent has prepared a draft.
          </AIApproval>
        </div>
      )}
    </div>
  );
}
