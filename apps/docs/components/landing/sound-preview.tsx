"use client";

import { SectionHeader } from "@docs/components/landing/section-header";
import { FloatingCoffee } from "@docs/components/mascot/floating-coffees";
import { CLASSIC_SAMPLES } from "@docs/lib/classic-sounds";
import {
  type DocsSoundCollection,
  FOLEY_SAMPLES,
} from "@docs/lib/foley-sounds";
import { bankDetails, soundBanks } from "@docs/lib/sound-collections";
import { VinylPreview } from "@repo/smoothui/components/breakable-vinyl";
import {
  createSoundPlayer,
  pickSoundVariation,
  SOUND_VARIATION_RATES,
} from "@repo/smoothui/components/interface-sounds";
import Link from "next/link";
import {
  IconArrowUpRightFill24,
  IconMediaPlayFill24,
} from "nucleo-core-fill-24";
import { useEffect, useRef, useState } from "react";
import { albumDirectory } from "./sound-cover";

export function SoundPreview({
  coverDirectory = albumDirectory,
}: {
  coverDirectory?: string;
}) {
  const [playing, setPlaying] = useState<DocsSoundCollection | null>(null);
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const synth = useRef<ReturnType<typeof createSoundPlayer> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const takes = useRef(new Map<DocsSoundCollection, number>());

  useEffect(
    () => () => {
      generation.current += 1;
      audio.current?.pause();
      synth.current?.dispose();
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const play = (bank: DocsSoundCollection) => {
    const attempt = ++generation.current;
    audio.current?.pause();
    synth.current?.stop();
    if (timer.current) {
      clearTimeout(timer.current);
    }
    const take = pickSoundVariation(
      SOUND_VARIATION_RATES.length,
      takes.current.get(bank),
    );
    takes.current.set(bank, take);
    setError(false);
    setPlaying(bank);
    timer.current = setTimeout(() => {
      if (attempt === generation.current) {
        setPlaying(null);
      }
    }, 460);
    if (bank !== "foley" && bank !== "classic") {
      synth.current ??= createSoundPlayer();
      synth.current.play(bank, "press", 0.55, take);
      return;
    }
    const source =
      bank === "foley" ? FOLEY_SAMPLES.press : CLASSIC_SAMPLES.press;
    if (!source) {
      setPlaying(null);
      setError(true);
      return;
    }
    audio.current ??= new Audio();
    const element = audio.current;
    element.src = source;
    element.preservesPitch = false;
    element.playbackRate = SOUND_VARIATION_RATES[take] ?? 1;
    element.volume = 0.55;
    element.play().catch(() => {
      if (attempt === generation.current) {
        setPlaying(null);
        setError(true);
      }
    });
  };

  return (
    <section
      aria-labelledby="landing-sounds-title"
      className="w-full border-border border-y py-16 md:py-24"
      id="sounds"
    >
      <div className="flex flex-wrap items-end justify-between gap-5">
        <SectionHeader
          align="left"
          description="Five collections, one gesture. Play a press from each record to hear what changes."
          id="landing-sounds-title"
          title="Give the gesture a sound."
        />
        <Link
          className="focus-ring state-transition inline-flex min-h-10 items-center gap-1.5 rounded-sm font-medium text-sm outline-none hover:text-foreground hover:underline hover:decoration-brand hover:underline-offset-4"
          href="/sounds"
        >
          Explore all sounds
          <IconArrowUpRightFill24 aria-hidden className="size-4" />
        </Link>
      </div>
      <div className="relative mt-8">
        <FloatingCoffee
          outfit="iced-latte"
          angle={-18}
          className="pointer-events-none absolute -top-12 left-[60%] z-10 hidden size-22 -translate-x-1/2 rotate-12 lg:block"
        />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {soundBanks.map((bank) => (
            <li className="min-w-0" key={bank}>
              <button
                aria-label={`Play a press from ${bankDetails[bank].name}`}
                className="focus-ring state-transition group relative block w-full min-w-0 cursor-pointer rounded-2xl border border-border bg-card p-1.5 text-left outline-none hover:border-foreground/30"
                data-playing={playing === bank}
                data-sui-sound="off"
                onClick={() => play(bank)}
                type="button"
              >
                <span
                  aria-hidden
                  className="relative isolate block aspect-[5/4] overflow-hidden rounded-xl bg-primary/45"
                >
                  <VinylPreview
                    className="absolute top-1/2 left-[12%] w-[56%] -translate-y-1/2"
                    cover={`${coverDirectory}/${bank}.webp`}
                    spinning={playing === bank}
                  />
                </span>
                <span
                  aria-hidden
                  className="overlay-surface absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-popover text-popover-foreground group-data-[playing=true]:bg-foreground group-data-[playing=true]:text-background"
                >
                  <IconMediaPlayFill24 className="size-4" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {error ? (
        <p className="mt-3 text-muted-foreground text-xs" role="status">
          Audio is unavailable in this browser.
        </p>
      ) : null}
    </section>
  );
}
