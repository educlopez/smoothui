"use client";
import MarkerSwipe from "@repo/smoothui/components/marker-swipe";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function MarkerSwipeDemo() {
  return (
    <div className="flex max-w-sm flex-col gap-5 text-pretty text-foreground leading-relaxed">
      <p>
        We reached the{" "}
        <MarkerSwipe preview={art.roseIce.src} alt={art.roseIce.alt}>
          lagoon
        </MarkerSwipe>{" "}
        just before dawn.
      </p>
      <p>
        By noon, the{" "}
        <MarkerSwipe preview={art.poppyField.src} alt={art.poppyField.alt}>
          black sand
        </MarkerSwipe>{" "}
        was warm.
      </p>
    </div>
  );
}
