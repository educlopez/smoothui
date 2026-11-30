"use client";

import { useInView, useReducedMotion } from "motion/react";
import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DemoOptionButton, DemoOptionsPanel } from "./demo-options";
import { GALLERY_ART, type GalleryArtwork } from "./shared/gallery-art";

interface TransitionRenderProps {
  children: ReactNode;
  className: string;
  transitionKey: string;
}

interface TransitionDemoFrameProps {
  artwork: readonly [GalleryArtwork, GalleryArtwork];
  renderTransition: (props: TransitionRenderProps) => ReactNode;
  toolbar?: ReactNode;
}

const AUTOPLAY_DELAY_MS = 680;

export function TransitionDemoFrame({
  artwork,
  renderTransition,
  toolbar,
}: TransitionDemoFrameProps) {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const [frame, setFrame] = useState(0);
  const photo = GALLERY_ART[artwork[frame % 2] ?? artwork[0]];

  useEffect(() => {
    if (!inView || reduceMotion || frame !== 0) {
      return;
    }
    const timer = window.setTimeout(() => setFrame(1), AUTOPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [frame, inView, reduceMotion]);

  return (
    <div className="w-full max-w-lg" ref={root}>
      {renderTransition({
        children: (
          <div className="relative aspect-[16/10] w-full">
            <Image
              alt={photo.alt}
              className="object-cover"
              fill
              loading="eager"
              sizes="(min-width: 640px) 512px, 100vw"
              src={photo.src}
              unoptimized
            />
          </div>
        ),
        className: "w-full overflow-hidden rounded-xl bg-muted",
        transitionKey: photo.src,
      })}
      <DemoOptionsPanel>
        {toolbar}
        <DemoOptionButton onClick={() => setFrame((value) => value + 1)}>
          Next image
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
