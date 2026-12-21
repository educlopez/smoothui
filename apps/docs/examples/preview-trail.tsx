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
        previews={[art.winterCascade.src, art.dawn.src, art.turquoiseFalls.src]}
      >
        Atmosphere
      </PreviewTrail>
      <PreviewTrail
        className="min-h-10 items-center"
        href="/docs/components?category=Text"
        detail="Text effects"
        previews={[art.striatedDunes.src, art.goldenMeadow.src, art.cinema.src]}
      >
        Typography
      </PreviewTrail>
      <PreviewTrail
        className="min-h-10 items-center"
        href="/docs/components?category=Apple"
        detail="Apple"
        previews={[art.glacierFace.src, art.goldenHeadland.src, art.dawn.src]}
      >
        Interactions
      </PreviewTrail>
    </nav>
  );
}
