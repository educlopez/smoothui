"use client";

import { switchPresets } from "@repo/smoothui/components/motion-switch";
import { cn } from "@repo/smoothui-utils";
import {
  IconChevronDownFill24 as ChevronDown,
  IconCodeFill24 as CodeXml,
  IconGauge2Fill24 as Gauge,
  IconRefreshFill24 as RotateCcw,
} from "nucleo-core-fill-24";
import { memo, type ReactNode, useState } from "react";
import { ElementStudio } from "./libraries/element-studio";
import { RecipeDialog } from "./recipe-dialog";
import { categories, type Recipe, recipes } from "./transition-recipes";
import { TransitionScene } from "./transition-scene";
import { TransitionStudio } from "./transition-studio";

const iconButton =
  "focus-ring state-transition inline-grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground";
const chip =
  "focus-ring state-transition inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium outline-none";
const install = "npx shadcn@latest add @smoothui/motion-switch";
const names = {
  Feedback: "SymbolTransition",
  Objects: "KeepsakeTransition",
  Photos: "PhotoTransition",
  Stacks: "StackTransition",
  Type: "TypeTransition",
};
function recipeCode(recipe: Recipe) {
  const name = names[recipe.category];
  const icons =
    recipe.category === "Feedback"
      ? `import { ${[...new Set([recipe.first, recipe.second])].join(", ")} } from "lucide-react"\n`
      : "";
  const attrs = () => {
    switch (recipe.category) {
      case "Objects":
        return `src="/cover.webp"\n        alt=""\n        caption="${recipe.caption}"`;
      case "Photos":
        return 'first="/before.webp"\n        second="/after.webp"\n        alt={active ? "After" : "Before"}';
      case "Type":
        return `first="${recipe.first}"\n        second="${recipe.second}"`;
      case "Stacks":
        return `items={[\n          <span key="a" className="block h-20 w-16 rounded-lg border bg-card">A</span>,\n          <span key="b" className="block h-20 w-16 rounded-lg border bg-card">B</span>,\n          <span key="c" className="block h-20 w-16 rounded-lg border bg-card">C</span>,\n        ]}`;
      default:
        return `first={<${recipe.first} />}\n        second={<${recipe.second}${recipe.first === recipe.second ? ' fill="currentColor"' : ""} />}`;
    }
  };
  return `"use client"

import { useState } from "react"
${icons}import { ${name} } from "@/components/smoothui/motion-switch"

export default function Example() {
  const [active, setActive] = useState(false)
  return (
    <button
      type="button"
      aria-label="${recipe.title}"
      aria-pressed={active}
      className="focus-ring min-h-10 min-w-10 outline-none"
      onClick={() => setActive(value => !value)}
    >
      <${name}
        active={active}
        effect="${recipe.effect}"
        ${attrs()}
      />
    </button>
  )
}`;
}

function TransitionDialog({
  recipe,
  close,
}: {
  recipe: Recipe;
  close: () => void;
}) {
  return (
    <RecipeDialog
      name={recipe.title}
      install={install}
      code={recipeCode(recipe)}
      slug="motion-switch"
      docs="Motion Switch"
      close={close}
    >
      <p className="text-muted-foreground text-sm">
        This example uses the transition without the gallery styling.{" "}
        {recipe.category === "Photos" &&
          "Replace the two image paths with your own."}
        {recipe.category === "Objects" &&
          "Replace /cover.webp with your own artwork."}
        {recipe.category === "Stacks" &&
          "Replace the three placeholders with your own non-interactive items."}
        {recipe.category === "Feedback" && "The icons use lucide-react."}
      </p>
    </RecipeDialog>
  );
}

const Tile = memo(function TransitionTile({
  recipe,
  rate,
  inspect,
}: {
  recipe: Recipe;
  rate: number;
  inspect: (recipe: Recipe) => void;
}) {
  const [active, setActive] = useState(false);
  const toggle = () => setActive((previous) => !previous);
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <button
        className="focus-ring relative isolate grid h-48 w-full cursor-pointer place-items-center overflow-hidden bg-muted/50 px-3 outline-none focus-visible:ring-inset"
        type="button"
        onClick={toggle}
        aria-pressed={active}
        aria-label={`Play ${recipe.title}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none grid w-full min-w-0 place-items-center"
        >
          <TransitionScene
            recipe={recipe}
            active={active}
            playbackRate={rate}
          />
        </span>
      </button>
      <div className="flex items-center gap-0.5 border-border border-t py-1 pr-1.5 pl-4">
        <span className="mr-auto truncate font-medium text-sm tracking-tight">
          {recipe.title}
        </span>
        <button
          type="button"
          aria-label={`Reverse ${recipe.title}`}
          title="Toggle transition"
          className={iconButton}
          onClick={toggle}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Code for ${recipe.title}`}
          title="View code"
          className={iconButton}
          onClick={() => inspect(recipe)}
        >
          <CodeXml size={17} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
});
const views = ["Playground", "Elements", "Presets", "Components"] as const;
type View = (typeof views)[number];
export function TransitionPlayground({
  elementSource,
  children,
  total,
}: {
  children: ReactNode;
  elementSource: string;
  total: number;
}) {
  const [category, filter] = useState<(typeof categories)[number]>("All");
  const [view, setView] = useState<View>("Playground");
  const [rate, setRate] = useState(1);
  const [selected, inspect] = useState<Recipe | null>(null);
  const familyLabel = category === "All" ? "All transitions" : category;
  const counts = {
    Components: total,
    Elements: 4,
    Playground: recipes.length,
    Presets: Object.keys(switchPresets).length,
  };
  return (
    <div className="not-prose">
      <div className="mb-5 flex gap-4 overflow-x-auto border-border border-b sm:gap-6">
        {views.map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={view === item}
            onClick={() => setView(item)}
            className={cn(
              "focus-ring state-transition flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 pb-1 font-medium text-sm outline-none focus-visible:ring-inset",
              view === item
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item}
            <span className="font-mono text-muted-foreground text-xs">
              {counts[item]}
            </span>
          </button>
        ))}
      </div>
      {view === "Playground" && (
        <>
          <div className="mb-4 flex items-center justify-between gap-2">
            <label
              className={cn(
                chip,
                "relative border border-border bg-card has-focus-visible:ring-2 has-focus-visible:ring-ring sm:hidden",
              )}
            >
              {familyLabel}
              <ChevronDown aria-hidden="true" size={16} />
              <select
                aria-label="Transition family"
                value={category}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={(event) => {
                  const next = categories.find(
                    (item) => item === event.target.value,
                  );
                  if (next) {
                    filter(next);
                  }
                }}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <fieldset
              aria-label="Transition family"
              className="hidden min-w-0 flex-wrap gap-1 sm:flex"
            >
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => filter(item)}
                  className={cn(
                    chip,
                    category === item
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {item}
                </button>
              ))}
            </fieldset>
            <label
              className={cn(
                chip,
                "relative cursor-pointer border border-border bg-card has-focus-visible:ring-2 has-focus-visible:ring-ring",
              )}
            >
              <Gauge size={16} aria-hidden="true" />
              <span aria-hidden="true">{rate}×</span>
              <select
                aria-label="Playback speed"
                value={rate}
                onChange={(event) => setRate(Number(event.target.value))}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              >
                {[1, 0.5, 0.25].map((speed) => (
                  <option key={speed} value={speed}>
                    {speed}×
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
            {recipes
              .filter(
                (recipe) => category === "All" || recipe.category === category,
              )
              .map((recipe) => (
                <Tile
                  key={recipe.title}
                  recipe={recipe}
                  rate={rate}
                  inspect={inspect}
                />
              ))}
          </div>
          {selected !== null && (
            <TransitionDialog recipe={selected} close={() => inspect(null)} />
          )}
        </>
      )}
      {view === "Elements" && <ElementStudio source={elementSource} />}
      {view === "Presets" && <TransitionStudio />}
      {view === "Components" && children}
    </div>
  );
}
