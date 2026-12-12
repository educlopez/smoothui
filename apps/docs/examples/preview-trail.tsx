"use client";
import PreviewTrail from "@repo/smoothui/components/preview-trail";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function PreviewTrailDemo() {
  return (
    <nav
      aria-label="Collections"
      className="@container grid w-full justify-center gap-1 overflow-clip py-32 @lg:pl-32 text-base tracking-tight"
    >
      <PreviewTrail
        className="min-h-10 items-center"
        href="/docs/components?category=Backgrounds"
        detail="Backgrounds"
        previews={[art.alpine.src, art.dawn.src, art.cove.src]}
      >
        Atmosphere
      </PreviewTrail>
      <PreviewTrail
        className="min-h-10 items-center"
        href="/docs/components?category=Text"
        detail="Text effects"
        previews={[art.canyon.src, art.forest.src, art.cinema.src]}
      >
        Typography
      </PreviewTrail>
      <PreviewTrail
        className="min-h-10 items-center"
        href="/docs/components?category=Apple"
        detail="Apple"
        previews={[art.glacier.src, art.coast.src, art.dawn.src]}
      >
        Interactions
      </PreviewTrail>
    </nav>
  );
}
