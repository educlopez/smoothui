"use client";

import { Pause, Play } from "lucide-react";
import type { Change } from "@docs/lib/component-filters";
import Image from "next/image";
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CATALOGUE_ACTION_CLASS,
  CATALOGUE_PREVIEW_SIZES,
  CataloguePreviewSurface,
} from "./catalogue-preview-card";

const MEDIA = "/catalogue";
const HOVER_DELAY_MS = 160;
const HOVER_QUERY =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

interface Playback {
  mode: "hover" | "manual";
  slug: string;
}

interface PlaybackController {
  active: Playback | null;
  enter: (slug: string) => void;
  leave: (slug: string) => void;
  stop: (slug: string) => void;
  toggle: (slug: string) => void;
}

const PlaybackContext = createContext<PlaybackController | null>(null);

export function MotionPreviewProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<Playback | null>(null);
  const pending = useRef<{
    slug: string;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  const cancelPending = useCallback((slug?: string) => {
    if (pending.current && (!slug || pending.current.slug === slug)) {
      clearTimeout(pending.current.timer);
      pending.current = null;
    }
  }, []);

  const stop = useCallback(
    (slug: string) => {
      cancelPending(slug);
      setActive((current) => (current?.slug === slug ? null : current));
    },
    [cancelPending],
  );

  useEffect(() => {
    const pauseAll = () => {
      cancelPending();
      setActive(null);
    };
    const visibility = () => {
      if (document.hidden) {
        pauseAll();
      }
    };
    const preference = window.matchMedia(HOVER_QUERY);
    const onPreferenceChange = () => {
      if (!preference.matches) {
        cancelPending();
        setActive((current) => (current?.mode === "hover" ? null : current));
      }
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", pauseAll);
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      cancelPending();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("blur", pauseAll);
      preference.removeEventListener("change", onPreferenceChange);
    };
  }, [cancelPending]);

  const enter = (slug: string) => {
    if (!window.matchMedia(HOVER_QUERY).matches) {
      return;
    }
    cancelPending();
    pending.current = {
      slug,
      timer: setTimeout(() => {
        pending.current = null;
        setActive((current) =>
          current?.mode === "manual" ? current : { mode: "hover", slug },
        );
      }, HOVER_DELAY_MS),
    };
  };

  const leave = (slug: string) => {
    cancelPending(slug);
    setActive((current) =>
      current?.slug === slug && current.mode === "hover" ? null : current,
    );
  };

  const toggle = (slug: string) => {
    cancelPending();
    setActive((current) =>
      current?.slug === slug ? null : { mode: "manual", slug },
    );
  };

  return (
    <PlaybackContext value={{ active, enter, leave, stop, toggle }}>
      {children}
    </PlaybackContext>
  );
}

interface MotionPreviewCardProps {
  change?: Change;
  href: string;
  meta?: string;
  priority?: boolean;
  slug: string;
  title: string;
}

export function MotionPreviewCard({
  change,
  href,
  meta,
  priority = false,
  slug,
  title,
}: MotionPreviewCardProps) {
  const playback = use(PlaybackContext);
  const stop = playback?.stop;
  const playing = playback?.active?.slug === slug;
  const stageRef = useRef<HTMLElement>(null);

  useEffect(() => () => stop?.(slug), [slug, stop]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!(stage && playing && stop)) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) {
        stop(slug);
      }
    });

    observer.observe(stage);
    return () => observer.disconnect();
  }, [playing, slug, stop]);

  return (
    <CataloguePreviewSurface
      action={
        <button
          aria-label={`${playing ? "Stop" : "Play"} ${title} preview`}
          className={CATALOGUE_ACTION_CLASS}
          onClick={() => playback?.toggle(slug)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              stop?.(slug);
            }
          }}
          onPointerEnter={() => playback?.leave(slug)}
          type="button"
        >
          {playing ? (
            <Pause aria-hidden="true" size={16} />
          ) : (
            <Play aria-hidden="true" fill="currentColor" size={16} />
          )}
        </button>
      }
      change={change}
      data-motion-preview={slug}
      href={href}
      meta={meta}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          playback?.enter(slug);
        }
      }}
      onPointerLeave={() => playback?.leave(slug)}
      ref={stageRef}
      title={title}
    >
      <Image
        alt=""
        className="pointer-events-none object-contain"
        fill
        priority={priority}
        sizes={CATALOGUE_PREVIEW_SIZES}
        src={`${MEDIA}/${slug}.webp`}
        unoptimized
      />
      {playing ? (
        <video
          autoPlay
          className="pointer-events-none absolute inset-0 size-full object-contain opacity-0 data-[playing]:opacity-100"
          inert
          muted
          onEnded={() => stop?.(slug)}
          onError={() => stop?.(slug)}
          onPlaying={(event) => {
            event.currentTarget.dataset.playing = "";
          }}
          playsInline
          src={`${MEDIA}/${slug}.mp4`}
        />
      ) : null}
    </CataloguePreviewSurface>
  );
}
