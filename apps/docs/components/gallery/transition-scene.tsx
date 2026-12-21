"use client";

import {
  GALLERY_ART,
  type GalleryArtwork,
} from "@docs/examples/shared/gallery-art";
import {
  KeepsakeTransition,
  PhotoTransition,
  StackTransition,
  SymbolTransition,
  TypeTransition,
} from "@repo/smoothui/components/motion-switch";
import { cn } from "@repo/smoothui-utils";
import { AppWindow, Camera, MapPin, Music2 } from "lucide-react";
import { icons, type Recipe } from "./transition-recipes";

interface State {
  active: boolean;
  playbackRate: number;
}
type Selection<T extends Recipe["category"]> = State & {
  recipe: Extract<Recipe, { category: T }>;
};

function Feedback({ recipe, active, playbackRate }: Selection<"Feedback">) {
  const { effect, labels } = recipe;
  const First = icons[recipe.first];
  const Second = icons[recipe.second];
  const solid =
    effect === "comet" ||
    effect === "confetti" ||
    effect === "pulse" ||
    (effect === "orbit" && active);
  return (
    <span
      className={cn(
        "inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-card px-5 font-semibold text-base shadow-sm ring-1 ring-foreground/10",
        !labels && "size-16 p-0",
        solid && "bg-foreground text-background",
        effect === "stamp" && "rounded-xl",
        effect === "lock" && "rounded-2xl bg-primary text-primary-foreground",
        effect === "chime" && "relative",
        effect === "ink" && "rounded-lg",
        effect === "comet" && "min-w-32",
      )}
    >
      <SymbolTransition
        active={active}
        playbackRate={playbackRate}
        effect={effect}
        className={cn(
          (effect === "burst" || effect === "confetti") && "text-brand",
          effect === "spark" && "text-warning",
          effect === "orbit" && !active && "text-warning",
          effect === "ink" && active && "text-info",
        )}
        first={
          <First
            size={24}
            strokeWidth={2}
            className={cn(effect === "pulse" && "fill-current")}
          />
        }
        second={
          <Second
            size={25}
            strokeWidth={2.2}
            className={cn(
              (effect === "burst" ||
                effect === "spark" ||
                effect === "pulse") &&
                "fill-current",
            )}
          />
        }
      />
      {labels !== undefined && (
        <TypeTransition
          first={labels[0]}
          second={labels[1]}
          active={active}
          effect={effect === "burst" ? "flipbook" : "cascade"}
          playbackRate={playbackRate}
          className="text-[1em] tabular-nums"
        />
      )}
      {effect === "chime" && !active && (
        <span className="absolute top-3.5 right-4 size-2.5 rounded-full bg-brand ring-2 ring-card" />
      )}
    </span>
  );
}

const textStyles = {
  carousel: "text-4xl font-semibold tracking-tighter",
  cascade: "font-serif text-5xl italic tracking-tighter",
  concertina: "text-4xl font-bold tracking-tight",
  decrypt:
    "rounded-xl bg-foreground px-4 py-3 font-mono text-2xl tracking-widest text-background",
  dissolve: "text-3xl tracking-tight",
  elastic: "text-3xl font-light tracking-wide",
  flipbook: "font-mono text-5xl tracking-tighter tabular-nums",
  pendulum: "font-serif text-5xl italic",
  split: "text-4xl font-semibold tracking-tight",
  typebar: "font-mono text-2xl uppercase tracking-tight",
};
function Typography({ recipe, active, playbackRate }: Selection<"Type">) {
  const { first, second, effect } = recipe;
  return (
    <span className="inline-flex items-center gap-3">
      {effect === "dissolve" && (
        <span
          className={cn(
            "size-3 rounded-full ring-4",
            active
              ? "bg-success ring-success/15"
              : "bg-smooth-600 ring-smooth-600/15",
          )}
        />
      )}
      <TypeTransition
        {...{ active, effect, first, playbackRate, second }}
        className={textStyles[effect]}
      />
      {effect === "typebar" && <span className="h-7 w-0.5 bg-brand" />}
    </span>
  );
}
const photo = (key: GalleryArtwork) => ({
  backgroundImage: `url("${GALLERY_ART[key].src}")`,
});
const tracks = ["Slope", "Low tide", "Reverie"];
const notes = ["New photo", "Album shared", "Invite sent"];
const dockIcons = [Camera, Music2, AppWindow];
function Print({
  effect,
  art,
  slot,
}: {
  effect: Extract<Recipe, { category: "Stacks" }>["effect"];
  art: GalleryArtwork;
  slot: number;
}) {
  if (effect === "index") {
    return (
      <span className="flex h-10 w-44 items-center gap-2 rounded-xl bg-card px-2.5 font-medium text-sm shadow-sm ring-1 ring-foreground/10">
        <span
          className="size-6 rounded-full bg-center bg-cover"
          style={photo(art)}
        />
        {notes[slot]}
      </span>
    );
  }
  if (effect === "dock") {
    const Icon = dockIcons[slot];
    return (
      <span
        className={cn(
          "grid size-12 place-items-center rounded-2xl bg-card shadow-sm ring-1 ring-foreground/10",
          slot === 1 && "bg-foreground text-background",
          slot === 2 && "text-info",
        )}
      >
        <Icon size={22} />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "relative block overflow-hidden rounded-xl bg-card shadow-md ring-1 ring-foreground/10",
        {
          deal: "h-24 w-[72px] p-1",
          dock: "",
          fan: "h-28 w-[86px] rounded-lg p-1 pb-4",
          float: "size-16 rounded-full p-1",
          helix: "size-[84px] p-1",
          shuffle: "h-24 w-[70px] p-1",
          terrace: "h-20 w-32 p-1",
        }[effect],
      )}
    >
      <span
        className={cn(
          "block size-full rounded-md bg-center bg-cover",
          effect === "float" && "rounded-full",
        )}
        style={photo(art)}
      />
      {effect === "helix" && (
        <span className="absolute inset-x-2 bottom-2 truncate rounded-sm bg-card px-1 text-[10px]">
          {tracks[slot]}
        </span>
      )}
      {effect === "terrace" && (
        <MapPin className="absolute top-6 left-1/2 size-5 -translate-x-1/2 rounded-full bg-card p-0.5 text-foreground" />
      )}
    </span>
  );
}
function Stack({ recipe, active, playbackRate }: Selection<"Stacks">) {
  const { art, effect } = recipe;
  const item = (slot: number) => (
    <Print effect={effect} art={art[slot]} slot={slot} />
  );
  return (
    <StackTransition
      active={active}
      effect={effect}
      playbackRate={playbackRate}
      items={[item(0), item(1), item(2)]}
    />
  );
}
export function TransitionScene({
  recipe,
  active,
  playbackRate,
}: State & { recipe: Recipe }) {
  const props = { active, playbackRate };
  switch (recipe.category) {
    case "Objects":
      return (
        <KeepsakeTransition
          {...props}
          effect={recipe.effect}
          src={GALLERY_ART[recipe.art].src}
          caption={recipe.caption}
          alt=""
        />
      );
    case "Feedback":
      return <Feedback recipe={recipe} {...props} />;
    case "Type":
      return <Typography recipe={recipe} {...props} />;
    case "Stacks":
      return <Stack recipe={recipe} {...props} />;
    default:
      return (
        <PhotoTransition
          first={GALLERY_ART[recipe.first].src}
          second={GALLERY_ART[recipe.second].src}
          alt=""
          effect={recipe.effect}
          {...props}
          className="w-52 rounded-xl shadow-md"
        />
      );
  }
}
