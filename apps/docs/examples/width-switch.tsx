"use client";
import WidthSwitch from "@repo/smoothui/components/width-switch";
import { GALLERY_ART as art } from "./shared/gallery-art";
export default function WidthSwitchDemo() {
  return (
    <WidthSwitch>
      <article className="flex @xs:flex-row flex-col items-center gap-4 rounded-2xl border border-border bg-card p-3 shadow-sm">
        <svg
          role="img"
          aria-label={art.sapphireLake.alt}
          className="h-28 @xs:w-28 w-full shrink-0 rounded-xl"
        >
          <title>{art.sapphireLake.alt}</title>
          <image
            href={art.sapphireLake.src}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
          />
        </svg>
        <div className="p-1">
          <h3 className="font-medium text-foreground tracking-tight">
            Alpine light
          </h3>
          <p className="text-muted-foreground text-sm">
            The first light of September crosses the ridge above the valley.
          </p>
        </div>
      </article>
    </WidthSwitch>
  );
}
