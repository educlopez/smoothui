"use client";
import { GALLERY_ART as art } from "@docs/examples/shared/gallery-art";
import { peaks } from "@docs/examples/shared/pronunciation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  IconArrowUpRightFill24 as ArrowUpRight,
  IconCodeFill24 as CodeXml,
} from "nucleo-core-fill-24";
import { type ReactNode, useState } from "react";
import { RecipeDialog } from "../recipe-dialog";
import Album from "./album";
import { ElementStudio } from "./element-studio";
import GradientPicker from "./gradient";
import MemberPass from "./pass";
import Reactions from "./reactions";
import Pronunciation from "./voice";
import WaterLog from "./water";

const photos = [art.coast, art.cove, art.dawn, art.terracotta, art.river];
const examples = [
  {
    effect: "Holographic Foil",
    id: "pass",
    name: "Membership pass",
    preview: <MemberPass />,
    slug: "holographic-foil",
  },
  {
    effect: "Prism Beam",
    id: "gradient",
    name: "Gradient picker",
    preview: <GradientPicker />,
    slug: "prism-beam",
  },
  {
    effect: "Paper Fan",
    id: "album",
    name: "Photo album",
    note: "Pass a title and photos with src and alt fields.",
    preview: <Album photos={photos} title="Along the coast" />,
    slug: "paper-fan",
  },
  {
    effect: "Voice Tide",
    id: "voice",
    name: "Audio preview",
    note: "Pass the word, audio src and normalized peaks from the recording.",
    preview: (
      <Pronunciation
        src="/smoothui-pronunciation.mp3"
        word="SmoothUI"
        peaks={peaks}
      />
    ),
    slug: "voice-tide",
  },
  {
    effect: "Liquid Cluster",
    id: "reactions",
    name: "Reaction picker",
    note: "Pass a photo with src and alt fields.",
    preview: <Reactions photo={art.alpine} />,
    slug: "liquid-cluster",
  },
  {
    effect: "Tidal Gauge",
    id: "water",
    name: "Water tracker",
    preview: <WaterLog />,
    slug: "tidal-gauge",
  },
] as const;

type Sample = (typeof examples)[number];
export function LibraryShowcase({
  sources,
  total,
  children,
}: {
  sources: Record<Sample["id"] | "elements", string>;
  total: number;
  children: ReactNode;
}) {
  const query = useSearchParams();
  const [catalog, setCatalog] = useState(
    query.has("category") || query.has("q")
  );
  const [current, setCurrent] = useState<Sample | null>(null);
  return (
    <div className="not-prose">
      <div className="mb-6 inline-flex rounded-xl bg-muted p-1">
        {["Examples", "All effects"].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={catalog === (i === 1)}
            className="focus-ring state-transition flex min-h-10 items-center gap-2 rounded-lg px-4 font-medium text-muted-foreground text-sm outline-none aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
            onClick={() => setCatalog(i === 1)}
          >
            {label}
            <span className="text-xs tabular-nums">
              {i === 1 ? total : examples.length + 2}
            </span>
          </button>
        ))}
      </div>
      {catalog ? null : <ElementStudio source={sources.elements} />}
      {catalog ? (
        children
      ) : (
        <div className="grid gap-x-5 gap-y-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr))]">
          {examples.map((item) => (
            <section className="min-w-0" key={item.id}>
              <div className="isolate grid h-80 place-items-center overflow-hidden rounded-2xl border border-border bg-muted/50">
                {item.preview}
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <h2 className="min-w-0">
                  <Link
                    href={`/docs/components/${item.slug}`}
                    className="focus-ring state-transition inline-flex min-h-10 flex-wrap items-center gap-x-2 rounded-sm font-medium text-sm outline-none hover:text-muted-foreground"
                  >
                    {item.name}
                    <span className="inline-flex items-center gap-1 font-normal text-muted-foreground text-xs">
                      {item.effect}
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </span>
                  </Link>
                </h2>
                <button
                  type="button"
                  className="focus-ring state-transition inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground"
                  aria-label={`Code for ${item.name}`}
                  title="View code"
                  onClick={() => setCurrent(item)}
                >
                  <CodeXml size={17} aria-hidden="true" />
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
      {current !== null && (
        <RecipeDialog
          name={current.name}
          code={sources[current.id]}
          install={`npx shadcn@latest add @smoothui/${current.slug}${current.id === "pass" ? " @smoothui/tokens" : ""}`}
          slug={current.slug}
          docs={current.effect}
          close={() => setCurrent(null)}
        >
          <p className="text-muted-foreground text-sm">
            Use Tailwind CSS with the SmoothUI tokens.{" "}
            {current.id === "pass" ? null : "Icons use lucide-react. "}
            {"note" in current ? current.note : null}
          </p>
        </RecipeDialog>
      )}
    </div>
  );
}
