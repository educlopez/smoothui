"use client";

import { Cover } from "@docs/components/landing/sound-cover";
import { SoundWaveform } from "@docs/components/landing/sound-waveform";
import { Button } from "@docs/components/smoothbutton";
import { useSoundToggle } from "@docs/components/sound-provider";
import type { DocsSoundCollection } from "@docs/lib/foley-sounds";
import { type CatalogSound, getCatalog } from "@docs/lib/sound-catalog";
import { bankDetails, soundBanks } from "@docs/lib/sound-collections";
import { cn } from "@repo/shadcn-ui/lib/utils";
import {
  createSoundPlayer,
  pickSoundVariation,
  renderSoundWav,
  useInterfaceSound,
} from "@repo/smoothui/components/interface-sounds";
import {
  IconDownloadFill24,
  IconHeartFill24,
  IconMagnifierFill24,
  IconMediaPlayFill24,
} from "nucleo-core-fill-24";
import { useEffect, useRef, useState } from "react";

const command = "npx shadcn@latest add @smoothui/interface-sounds";

const sample = `"use client";

import { InterfaceSoundProvider, SoundScope } from
  "@/components/smoothui/interface-sounds";

<InterfaceSoundProvider enabled={userEnabledSound}>
  <SoundScope>
    <App />
  </SoundScope>
</InterfaceSoundProvider>`;

const library = Object.fromEntries(
  soundBanks.map((bank) => [bank, getCatalog(bank)])
) as Record<DocsSoundCollection, CatalogSound[]>;

const action =
  "focus-ring grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground";
const tab =
  "focus-ring state-transition min-h-10 rounded-full px-3 text-sm text-muted-foreground outline-none hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground";
const favoritesKey = "sui-sound-favorites";
const formatDuration = (ms: number) =>
  ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`;

export function SoundLibrary() {
  const [bank, setBank] = useState<DocsSoundCollection>("classic");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [active, setActive] = useState<string>();
  const [played, setPlayed] = useState<Partial<Record<string, number>>>({});
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const { collection, enabled, setCollection, setEnabled, suppressed } =
    useSoundToggle();
  const playUi = useInterfaceSound();
  const toggleEnabled = (next: boolean) => {
    setEnabled(next);
    if (next && !enabled && !suppressed) {
      playUi("toggle-on", { preview: true });
    }
  };
  const media = useRef<HTMLAudioElement>(null);
  const synth = useRef<ReturnType<typeof createSoundPlayer>>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const previous = useRef(new Map<string, number>());
  const generation = useRef(0);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem(favoritesKey) ?? "[]"
      );
      if (Array.isArray(stored)) {
        setFavorites(
          stored.filter((key): key is string => typeof key === "string")
        );
      }
    } catch {
      // The collection remains usable without local storage.
    }
    return () => {
      media.current?.pause();
      synth.current?.dispose();
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const keyOf = (item: CatalogSound) => `${bank}/${item.id}`;
  const stop = () => {
    generation.current += 1;
    media.current?.pause();
    synth.current?.stop();
    if (timer.current) {
      clearTimeout(timer.current);
    }
    setActive(undefined);
  };
  const play = (item: CatalogSound) => {
    stop();
    setStatus("");
    const request = generation.current;
    const id = keyOf(item);
    const take = pickSoundVariation(
      item.takes.length,
      previous.current.get(id)
    );
    previous.current.set(id, take);
    setPlayed((existing) => ({ ...existing, [id]: take }));
    setActive(id);
    const selected = item.takes[take];
    if (selected.file) {
      media.current ??= new Audio();
      const clip = media.current;
      clip.src = selected.file;
      clip.volume = 0.55;
      const finish = () => {
        if (request === generation.current) {
          setActive(undefined);
        }
      };
      clip.onended = finish;
      clip.play().catch(() => {
        if (request === generation.current) {
          finish();
          setStatus("Audio could not be played.");
        }
      });
    } else if (item.synth && item.cue) {
      synth.current ??= createSoundPlayer();
      synth.current.play(item.synth, item.cue, 0.55, take);
      timer.current = setTimeout(
        () => setActive(undefined),
        selected.wave.duration
      );
    }
  };

  const download = async (item: CatalogSound, take: number) => {
    if (!(item.synth && item.cue)) {
      return;
    }
    try {
      const url = URL.createObjectURL(
        await renderSoundWav(item.synth, item.cue, 0.55, take)
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `smoothui-${item.synth}-${item.cue}-take-${take + 1}.wav`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setStatus("WAV export is unavailable.");
    }
  };

  const changeBank = (next: DocsSoundCollection) => {
    stop();
    setBank(next);
    setQuery("");
    setSavedOnly(false);
    setStatus("");
  };

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id)
      ? favorites.filter((key) => key !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next));
    } catch {
      // Favorites are still available in this tab.
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      playUi("success");
    } catch {
      setStatus("Copy the command from the code block.");
      playUi("error");
    }
  };

  const items = library[bank].filter(
    (item) =>
      (!savedOnly || favorites.includes(keyOf(item))) &&
      `${item.name} ${item.category}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-24 pb-28 sm:px-8 sm:pt-28">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 border-border border-b pb-4">
        <div>
          <p className="font-medium text-brand-ink text-xs">SmoothUI</p>
          <h1 className="mt-1 font-allo-display font-semibold text-3xl tracking-tight sm:text-4xl">
            Sound effects
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Short interface sounds, with a different take on each play.
          </p>
        </div>
      </header>

      <section aria-label="Sound collections">
        <fieldset
          aria-label="Choose a sound collection"
          className="flex min-w-0 gap-2 overflow-x-auto p-1 pb-2"
        >
          {soundBanks.map((key) => (
            <button
              aria-pressed={bank === key}
              className="focus-ring relative isolate aspect-6/5 w-32 shrink-0 overflow-hidden rounded-xl bg-muted text-left outline-none ring-brand ring-offset-2 ring-offset-background aria-pressed:ring-2 sm:w-37 md:w-auto md:flex-1"
              key={key}
              onClick={() => changeBank(key)}
              type="button"
            >
              <Cover bank={key} />
              <span className="absolute bottom-3 left-3 font-medium text-sm text-white">
                {bankDetails[key].name}
              </span>
            </button>
          ))}
        </fieldset>

        <div className="mt-4 mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-allo-display font-semibold text-xl">
              {bankDetails[bank].name}
            </h2>
            <p className="mt-1 text-muted-foreground text-sm">
              {bankDetails[bank].description}
            </p>
          </div>
          {suppressed ? null : (
            <Button
              data-sui-sound={enabled ? "select" : "off"}
              onClick={() => {
                setCollection(bank);
                toggleEnabled(true);
              }}
              size="sm"
              variant="outline"
            >
              {enabled && collection === bank
                ? "Active in SmoothUI"
                : "Use in SmoothUI"}
            </Button>
          )}
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <label className="flex min-h-11 min-w-44 flex-1 items-center gap-2 rounded-xl border border-input bg-card px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
            <IconMagnifierFill24 aria-hidden className="size-4 shrink-0" />
            <input
              aria-label="Search sounds in this collection"
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none md:text-sm"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${bankDetails[bank].name} sounds…`}
              type="search"
              value={query}
            />
            <span className="shrink-0 font-mono text-xs">{items.length}</span>
          </label>
          <button
            aria-pressed={savedOnly}
            className={tab}
            onClick={() => setSavedOnly(!savedOnly)}
            type="button"
          >
            Favorites
          </button>
        </div>

        <div
          aria-hidden
          className="hidden grid-cols-[minmax(0,1.8fr)_minmax(80px,.65fr)_5rem_5.5rem] items-center gap-3 border-border border-b px-2 py-2 text-muted-foreground text-xs sm:grid"
        >
          <span>Sound</span>
          <span>Waveform</span>
          <span>Duration</span>
          <span className="text-right">Actions</span>
        </div>
        {items.length === 0 ? (
          <p
            className="rounded-xl border border-border p-5 text-muted-foreground text-sm"
            role="status"
          >
            No sounds match this view.
          </p>
        ) : null}
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const id = keyOf(item);
            const saved = favorites.includes(id);
            const isPlaying = active === id;
            const playedTake = played[id];
            const take = playedTake ?? Math.floor(item.takes.length / 2);
            const { file, wave } = item.takes[take];
            return (
              <li
                className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-2 py-2 data-[playing=true]:bg-brand/5 sm:grid-cols-[minmax(0,1.8fr)_minmax(80px,.65fr)_5rem_5.5rem] sm:py-1"
                data-playing={isPlaying}
                data-sound-take={take + 1}
                key={id}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    aria-label={`Play ${item.name}`}
                    data-sui-sound="off"
                    className={cn(
                      action,
                      "bg-muted text-foreground",
                      isPlaying && "text-brand-ink"
                    )}
                    onClick={() => play(item)}
                    type="button"
                  >
                    <IconMediaPlayFill24 aria-hidden className="size-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-sm">{item.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {item.category} <span aria-hidden>·</span>{" "}
                      {playedTake === undefined
                        ? `${item.takes.length} takes`
                        : `Take ${playedTake + 1}/${item.takes.length}`}
                      <span className="sm:hidden">
                        {" "}
                        · {formatDuration(wave.duration)}
                      </span>
                    </p>
                  </div>
                </div>
                <SoundWaveform
                  bins={wave.bins}
                  className={cn(
                    "hidden h-6 text-muted-foreground/65 sm:block",
                    isPlaying && "text-brand-ink"
                  )}
                />
                <span className="hidden font-mono text-muted-foreground text-xs sm:block">
                  {formatDuration(wave.duration)}
                </span>
                <div className="flex justify-end">
                  {file ? (
                    <a
                      aria-label={`Download ${item.name} WAV`}
                      className={action}
                      download
                      href={file}
                    >
                      <IconDownloadFill24 aria-hidden className="size-4" />
                    </a>
                  ) : (
                    <button
                      aria-label={`Download ${item.name} WAV`}
                      className={action}
                      onClick={() => download(item, take)}
                      type="button"
                    >
                      <IconDownloadFill24 aria-hidden className="size-4" />
                    </button>
                  )}
                  <button
                    aria-label={`Favorite ${item.name}`}
                    aria-pressed={saved}
                    className={cn(action, saved && "text-brand-ink")}
                    onClick={() => toggleFavorite(id)}
                    type="button"
                  >
                    <IconHeartFill24 aria-hidden className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="min-h-5 text-muted-foreground text-xs" role="status">
          {status}
        </p>
      </section>

      <section className="mt-12 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="font-allo-display font-semibold text-2xl">
            Sound is opt-in.
          </h2>
          <p className="mt-3 max-w-lg text-muted-foreground text-sm leading-relaxed">
            Components stay silent unless you install this registry item and
            enable the provider. Add one scope around the app or around a single
            demo. It covers semantic controls; use{" "}
            <code>useInterfaceSound()</code> for a confirmed success, a finished
            drag, or a custom gesture. Use <code>data-sui-sound="off"</code> to
            exclude a subtree.
          </p>
          {suppressed ? (
            <p className="mt-3 text-muted-foreground text-sm">
              You can preview each sound here. Interface audio is suppressed on
              touch-first devices.
            </p>
          ) : (
            <Button
              className="mt-4"
              data-sui-sound="off"
              onClick={() => toggleEnabled(!enabled)}
              size="sm"
              variant="outline"
              aria-pressed={enabled}
            >
              {enabled ? "Mute interface sounds" : "Enable interface audio"}
            </Button>
          )}
        </div>
        <div className="min-w-0 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-border border-b pb-3">
            <code className="text-foreground text-xs sm:text-sm">
              {command}
            </code>
            <Button
              data-sui-sound="off"
              onClick={copy}
              size="sm"
              variant="outline"
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <pre className="mt-4 overflow-x-auto text-foreground text-xs leading-relaxed">
            <code>{sample}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
