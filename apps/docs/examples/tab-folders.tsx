import TabFolders from "@repo/smoothui/components/tab-folders";
import { Aperture, Mountain, Orbit, Sun, Trees, Waves } from "lucide-react";

const tabs = [
  {
    icon: <Aperture className="size-3.5 text-brand-ink" />,
    id: "studio",
    title: "Studio",
  },
  {
    icon: <Waves className="size-3.5 text-blue-ink" />,
    id: "coast",
    title: "Coast",
  },
  {
    icon: <Sun className="size-3.5 text-amber-ink" />,
    id: "dunes",
    title: "Dunes",
  },
  {
    icon: <Mountain className="size-3.5 text-blue-ink" />,
    id: "alpine",
    title: "Alpine",
  },
  {
    icon: <Orbit className="size-3.5 text-brand-ink" />,
    id: "lagoon",
    title: "Lagoon",
  },
  {
    icon: <Trees className="size-3.5 text-green-ink" />,
    id: "forest",
    title: "Forest",
  },
];

const frames = [
  "tidal-cove",
  "terracotta-dunes",
  "alpine-dawn",
  "glacial-lagoon",
  "emerald-forest",
  "turquoise-canyon",
];

export default function TabFoldersDemo() {
  return (
    <TabFolders tabs={tabs}>
      <div className="px-3 pt-3 pb-2">
        <div className="font-semibold text-sm">Field studies</div>
        <div className="text-muted-foreground text-xs">
          Sourcebook · 6 references
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2.5 pb-2.5" data-tab-board="">
        {frames.map((name) => (
          // biome-ignore lint/performance/noImgElement: this local image grid is cropped by the demo.
          <img
            alt=""
            height={160}
            width={240}
            className="aspect-[3/2] w-full rounded-md object-cover"
            key={name}
            src={`/examples/gallery-art/${name}.webp`}
          />
        ))}
      </div>
    </TabFolders>
  );
}
