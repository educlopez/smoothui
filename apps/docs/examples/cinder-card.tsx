"use client";

import CinderCard from "@repo/smoothui/components/cinder-card";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GALLERY_ART } from "./shared/gallery-art";

export const fullCanvas = true;

const images = [
  GALLERY_ART.dawn,
  GALLERY_ART.redEscarpment,
  GALLERY_ART.inkTide,
];
const motionPreference = "(prefers-reduced-motion: reduce)";

export default function CinderCardDemo() {
  const [version, setVersion] = useState(0);
  const [progress, setProgress] = useState(0);
  const [removed, setRemoved] = useState(false);
  const [liked, setLiked] = useState(false);
  const replay = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const artwork = images[version % images.length] ?? images[0];

  useEffect(() => {
    if (
      window.matchMedia(motionPreference).matches ||
      stage.current?.closest("#poster-root:not([data-gallery-capture])")
    ) {
      setProgress(1);
      return;
    }
    const start = performance.now();
    const duration = version === 0 ? 1350 : 1120;
    let frame = 0;
    let previous = 0;
    const update = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      if (now - previous > 28 || elapsed === 1) {
        setProgress(1 - (1 - elapsed) ** 2.2);
        previous = now;
      }
      if (elapsed < 1) {
        frame = requestAnimationFrame(update);
      }
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [version]);

  useEffect(() => {
    if (removed) {
      replay.current?.focus();
    }
  }, [removed]);

  return (
    <div
      className="grid h-dvh in-[#poster-root:not([data-gallery-capture])]:h-96 w-full place-items-center overflow-clip bg-smooth-1000 px-4 dark:bg-smooth-50"
      ref={stage}
    >
      {removed ? (
        <button
          className="focus-ring state-transition flex min-h-11 items-center gap-2 rounded-full bg-smooth-950 px-4 text-sm text-smooth-50 outline-none hover:bg-smooth-900 dark:bg-smooth-200 dark:text-smooth-1000 dark:hover:bg-smooth-300"
          onClick={() => {
            setProgress(0);
            setLiked(false);
            setVersion((previous) => previous + 1);
            setRemoved(false);
          }}
          ref={replay}
          type="button"
        >
          <Plus aria-hidden="true" size={16} /> Reveal another image
        </button>
      ) : (
        <CinderCard
          alt={artwork.alt}
          liked={liked}
          onDelete={() => setRemoved(true)}
          onDownload={() => {
            const link = document.createElement("a");
            link.href = artwork.src;
            link.download = artwork.src.split("/").at(-1) ?? "image.webp";
            link.click();
          }}
          onLikedChange={setLiked}
          progress={progress}
          src={artwork.src}
        />
      )}
    </div>
  );
}
