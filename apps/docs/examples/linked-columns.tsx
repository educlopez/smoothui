import LinkedColumns from "@repo/smoothui/components/linked-columns";
import Image from "next/image";

const lanes = [
  [
    "Field notes",
    "Dispatches from a slower landscape.",
    "alpine-dawn",
    "Above the tree line",
  ],
  [
    "Workbench",
    "Editor studies and working drafts.",
    "terracotta-dunes",
    "Clay and shadow",
  ],
  [
    "Photos",
    "An ongoing study of colour and terrain.",
    "turquoise-canyon",
    "The river bend",
  ],
  [
    "Writing",
    "Loose ideas collected on the way.",
    "volcanic-coast",
    "An edge of the island",
  ],
].map(([title, description, slug, caption]) => ({
  content: (
    <div className="grid gap-2">
      <figure className="overflow-hidden rounded-md border border-border">
        <div className="relative aspect-[1.65] bg-muted">
          <Image
            alt=""
            className="object-cover"
            fill
            sizes="260px"
            src={`/examples/gallery-art/${slug}.webp`}
            unoptimized
          />
        </div>
        <figcaption className="truncate px-2 py-1.5 font-medium text-[10px]">
          {caption}
        </figcaption>
      </figure>
      <p className="border-border border-t pt-2 text-[10px] text-muted-foreground">
        Spring edition
      </p>
    </div>
  ),
  description,
  id: slug,
  title,
}));
export default function LinkedColumnsDemo() {
  return (
    <LinkedColumns
      columns={lanes}
      defaultWidth={158}
      widths={[130, 158, 198, 236]}
    />
  );
}
