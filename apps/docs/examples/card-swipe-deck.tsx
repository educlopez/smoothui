"use client";

import type {
  CardSwipeDeckHandle,
  CardSwipeDeckItem,
} from "@repo/smoothui/components/card-swipe-deck";
import CardSwipeDeck from "@repo/smoothui/components/card-swipe-deck";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { sceneById } from "@smoothui/data/scenes";
import { Heart, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";

const PROFILES = [
  {
    age: 27,
    id: "nova",
    location: "Lisbon · 4 km away",
    name: "Maya",
    portrait: "maya-solis",
    tags: ["Product design", "Film", "Cortado"],
  },
  {
    age: 31,
    id: "kai",
    location: "Porto · 12 km away",
    name: "Luca",
    portrait: "luca-moretti",
    tags: ["Frontend", "Bouldering", "Vinyl"],
  },
  {
    age: 24,
    id: "ines",
    location: "Lisbon · 2 km away",
    name: "Sasha",
    portrait: "sasha-kim",
    tags: ["Illustration", "Ceramics", "Jazz"],
  },
  {
    age: 29,
    id: "sage",
    location: "Braga · 38 km away",
    name: "Inês",
    portrait: "ines-moreau",
    tags: ["Motion", "Surfing", "Ramen"],
  },
  {
    age: 26,
    id: "mira",
    location: "Sintra · 21 km away",
    name: "Hana",
    portrait: "hana-park",
    tags: ["Type design", "Trail running"],
  },
] as const;

const items: CardSwipeDeckItem[] = PROFILES.map((profile) => {
  const portrait = sceneById(profile.portrait);
  if (!portrait) {
    throw new Error(`Missing portrait: ${profile.portrait}`);
  }
  return {
    content: (
      <div className="relative h-full w-full bg-muted">
        <Image
          alt={portrait.alt}
          className="h-full w-full object-cover"
          height={760}
          src={portrait.src}
          unoptimized
          width={600}
        />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-5">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-2xl text-white tracking-tight">
              {profile.name}
            </span>
            <span className="font-light text-white/85 text-xl tabular-nums">
              {profile.age}
            </span>
          </div>
          <span className="text-[13px] text-white/75">{profile.location}</span>
          <div className="flex flex-wrap gap-1.5">
            {profile.tags.map((tag) => (
              <span
                className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] text-white/90 ring-1 ring-white/25 backdrop-blur-sm"
                key={tag}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    ),
    id: profile.id,
  };
});

export default function CardSwipeDeckDemo() {
  const deckRef = useRef<CardSwipeDeckHandle>(null);
  const [liked, setLiked] = useState<string[]>([]);
  const [passed, setPassed] = useState<string[]>([]);

  const handleSwipe = (id: string, direction: "left" | "right") => {
    if (direction === "right") {
      setLiked((prev) => [...prev, id]);
    } else {
      setPassed((prev) => [...prev, id]);
    }
  };

  const reset = () => {
    setLiked([]);
    setPassed([]);
    deckRef.current?.reset();
  };

  return (
    <div className="flex w-full items-center justify-center gap-5 py-8 max-sm:overflow-x-clip max-[510px]:flex-col max-[510px]:gap-3 max-[510px]:py-2 sm:gap-9">
      <CardSwipeDeck
        className="h-[400px] w-[286px] max-w-full max-[510px]:h-[clamp(320px,61dvh,400px)] sm:h-[480px] sm:w-[340px]"
        items={items}
        labels={{ left: "Nope", right: "Like" }}
        onSwipe={handleSwipe}
        ref={deckRef}
      />

      <div className="flex w-[132px] shrink-0 flex-col gap-6 max-[510px]:w-full max-[510px]:max-w-[286px] max-[510px]:flex-row max-[510px]:items-center max-[510px]:justify-between max-[510px]:gap-2 sm:w-[152px]">
        <div className="flex flex-col gap-2.5 max-[510px]:flex-row">
          <div className="flex items-baseline justify-between gap-2 border-foreground/10 border-b pb-2 max-[510px]:border-0 max-[510px]:pb-0">
            <span className="text-muted-foreground text-xs">Liked</span>
            <span className="font-semibold text-green-ink text-lg tabular-nums">
              {liked.length}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-foreground/10 border-b pb-2 max-[510px]:border-0 max-[510px]:pb-0">
            <span className="text-muted-foreground text-xs">Passed</span>
            <span className="font-semibold text-destructive-ink text-lg tabular-nums">
              {passed.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SmoothButton
            aria-label="Pass"
            color="destructive"
            onClick={() => deckRef.current?.swipeLeft()}
            shape="pill"
            size="icon"
            variant="soft"
          >
            <X />
          </SmoothButton>
          <SmoothButton
            aria-label="Like"
            color="green"
            onClick={() => deckRef.current?.swipeRight()}
            shape="pill"
            size="icon"
            variant="solid"
          >
            <Heart />
          </SmoothButton>
        </div>
      </div>
      <DemoOptionsPanel>
        <DemoOptionButton onClick={reset}>Reset deck</DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
