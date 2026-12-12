"use client";
import PaperFan from "@repo/smoothui/components/paper-fan";
import { ArrowLeft, ArrowRight, Images } from "lucide-react";
import { useState } from "react";

const button =
  "focus-ring state-transition grid size-10 place-items-center rounded-full bg-card shadow-sm outline-none hover:bg-muted";
export default function Album({
  photos,
  title,
}: {
  photos: readonly { src: string; alt: string }[];
  title: string;
}) {
  const [current, setCurrent] = useState<number | null>(null);
  const [spread, setSpread] = useState(false);
  if (!photos.length) {
    return null;
  }
  if (current === null) {
    return (
      <button
        type="button"
        className="focus-ring grid w-full max-w-72 justify-items-center rounded-xl outline-none"
        onClick={() => setCurrent(0)}
        onFocus={() => setSpread(true)}
        onBlur={() => setSpread(false)}
        onPointerEnter={() => {
          if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
            setSpread(true);
          }
        }}
        onPointerLeave={() => setSpread(false)}
      >
        <PaperFan
          images={photos.map((p) => p.src)}
          spread={spread ? 138 : 88}
        />
        <strong className="font-semibold text-lg tracking-tight">
          {title}
        </strong>
        <span className="text-muted-foreground text-sm">
          {photos.length} photos
        </span>
      </button>
    );
  }
  return (
    <div className="relative size-full">
      <svg className="size-full" role="img" aria-label={photos[current].alt}>
        <image
          width="100%"
          height="100%"
          href={photos[current].src}
          preserveAspectRatio="xMidYMid slice"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
        <button
          className={button}
          type="button"
          aria-label="Previous photo"
          onClick={() =>
            setCurrent((current + photos.length - 1) % photos.length)
          }
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="focus-ring flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm outline-none"
          aria-label="Back to album"
          onClick={() => setCurrent(null)}
        >
          <Images size={15} aria-hidden="true" />
          <span aria-live="polite">
            {current + 1} / {photos.length}
          </span>
        </button>
        <button
          className={button}
          type="button"
          aria-label="Next photo"
          onClick={() => setCurrent((current + 1) % photos.length)}
        >
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
