"use client";
import { GALLERY_ART as art } from "@docs/examples/shared/gallery-art";
import type { Material } from "@repo/smoothui/components/element-flow";
import {
  IconCodeFill24 as CodeXml,
  IconDropletFill24 as Droplets,
  IconFireFlameFill24 as Flame,
  IconMountainFill24 as Mountain,
  IconWindFill24 as Wind,
} from "nucleo-core-fill-24";
import { useState } from "react";
import { RecipeDialog } from "../recipe-dialog";
import { FocusTimer, PhotoSwitch } from "./elements";

const options = [
  { Icon: Droplets, id: "water", name: "Water" },
  { Icon: Flame, id: "fire", name: "Fire" },
  { Icon: Mountain, id: "earth", name: "Earth" },
  { Icon: Wind, id: "air", name: "Air" },
] as const;
const control =
  "focus-ring state-transition inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground";
export function ElementStudio({ source }: { source: string }) {
  const [material, setMaterial] = useState<Material>("water");
  const [slow, setSlow] = useState(false);
  const [compact, setCompact] = useState(false);
  const [code, setCode] = useState(false);
  return (
    <section className="mb-6 min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-lg tracking-tight">Element Flow</h2>
        <fieldset
          aria-label="Material"
          className="order-last grid w-full grid-cols-4 rounded-xl bg-muted p-1 md:order-none md:flex md:w-auto"
        >
          {options.map(({ id, name, Icon }) => (
            <button
              type="button"
              key={id}
              aria-pressed={material === id}
              className="focus-ring state-transition inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-1 font-medium text-muted-foreground text-sm outline-none hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm sm:px-3"
              onClick={() => setMaterial(id)}
            >
              <Icon aria-hidden="true" size={16} />
              {name}
            </button>
          ))}
        </fieldset>
        <button
          type="button"
          className={control}
          onClick={() => setCode(true)}
          aria-label="Code for Element Flow"
        >
          <CodeXml size={17} aria-hidden="true" />
          Code
        </button>
      </div>
      <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr))]">
        <div className="min-w-0">
          <FocusTimer material={material} compact={compact} />
          <div className="mt-1 flex items-center justify-between text-muted-foreground text-sm">
            {compact ? "Slide to set minutes" : "Drag to set minutes"}
            <button
              type="button"
              className={control}
              aria-pressed={compact}
              onClick={() => setCompact(!compact)}
            >
              Compact
            </button>
          </div>
        </div>
        <div className="min-w-0">
          <PhotoSwitch
            first={art.coast}
            second={art.dawn}
            material={material}
            playbackRate={slow ? 0.25 : 1}
          />
          <div className="mt-1 flex items-center justify-between text-muted-foreground text-sm">
            Tap to switch photos
            <button
              className={control}
              type="button"
              aria-label="Slow motion"
              aria-pressed={slow}
              onClick={() => setSlow(!slow)}
            >
              0.25×
            </button>
          </div>
        </div>
      </div>
      {code ? (
        <RecipeDialog
          name="Element Flow"
          docs="Element Flow"
          code={source}
          slug="element-flow"
          install="npx shadcn@latest add @smoothui/element-flow"
          close={() => setCode(false)}
        >
          <p className="text-muted-foreground text-sm">
            Pass <code>material="{material}"</code> to any example. Supply two
            photos with src and alt fields for PhotoSwitch. Icons use
            lucide-react.
          </p>
        </RecipeDialog>
      ) : null}
    </section>
  );
}
