"use client";

import CinderCard from "@repo/smoothui/components/cinder-card";
import { useEffect, useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";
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
      stage.current
        ?.querySelector<HTMLButtonElement>(
          "[data-demo-options] button[aria-expanded]",
        )
        ?.focus({ preventScroll: true });
    }
  }, [removed]);

  return (
    <div
      className="grid h-dvh in-[#poster-root:not([data-gallery-capture])]:h-96 w-full place-items-center overflow-clip px-4"
      ref={stage}
    >
      {!removed && (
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
      <DemoOptionsPanel>
        <DemoOptionButton
          onClick={() => {
            setProgress(0);
            setLiked(false);
            setVersion((previous) => previous + 1);
            setRemoved(false);
          }}
        >
          Reveal another image
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
