"use client";

import type { SceneSlug } from "@docs/components/gallery/preview-scenes";
import { SongView } from "@docs/examples/portfolio-island/views";
import AIApproval from "@repo/smoothui/components/ai-approval";
import BreakableVinyl from "@repo/smoothui/components/breakable-vinyl";
import { StatusIsland } from "@repo/smoothui/components/dynamic-island";
import { Music2 } from "lucide-react";
import { useRef } from "react";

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
      className="light relative isolate grid h-[280px] w-[480px] place-items-center overflow-hidden bg-muted"
      data-clip-stage=""
    >
      {scene === "dynamic-island" && (
        <StatusIsland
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
