import CornerTabs from "@repo/smoothui/components/corner-tabs";

const views = [
  {
    caption: "A notebook for time outside.",
    id: "index",
    image: "alpine-dawn",
    label: "Field Notes",
    title: "Field Notes",
  },
  {
    caption: "A study in glacial blue.",
    id: "water",
    image: "glacial-lagoon",
    label: "Waterlines",
    title: "Waterlines",
  },
  {
    caption: "Before the first footsteps.",
    id: "light",
    image: "alpine-dawn",
    label: "First Light · Alpine Journal",
    title: "First Light",
  },
  {
    caption: "Places worth returning to.",
    id: "atlas",
    image: "glacial-lagoon",
    label: "Atlas",
    title: "Atlas",
  },
].map(({ id, label, title, caption, image }) => ({
  content: (
    <div className="flex size-full flex-col gap-3 p-4 text-foreground sm:p-5">
      <div className="space-y-0.5">
        <p className="font-semibold text-lg leading-tight sm:text-2xl">
          {title}
        </p>
        <p className="text-muted-foreground text-xs">{caption}</p>
      </div>
      {/* biome-ignore lint/performance/noImgElement: The same local image lives in each tab panel. */}
      <img
        alt=""
        className="h-full min-h-0 w-full flex-1 rounded-xl object-cover"
        height={480}
        src={`/examples/gallery-art/${image}.webp`}
        width={640}
      />
    </div>
  ),
  id,
  label,
}));

export default function CornerTabsDemo() {
  return <CornerTabs items={views} />;
}
