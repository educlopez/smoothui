"use client";
import LiquidCluster from "@repo/smoothui/components/liquid-cluster";
import { Flame, Heart, Smile, Star, ThumbsUp, X } from "lucide-react";
import { useRef, useState } from "react";

const choices = [
  { Icon: ThumbsUp, name: "Like" },
  { Icon: Flame, name: "Fire" },
  { Icon: Heart, name: "Love" },
  { Icon: Star, name: "Favorite" },
  { Icon: Smile, name: "Smile" },
];
export default function Reactions({
  photo,
}: {
  photo: { src: string; alt: string };
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [selected, select] = useState(choices[2]);
  const Current = open ? X : selected.Icon;
  return (
    <div className="relative grid size-full place-items-center">
      <svg
        className="absolute inset-0 size-full"
        role="img"
        aria-label={photo.alt}
      >
        <image
          href={photo.src}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid slice"
        />
      </svg>
      <div className="relative grid h-28 w-52 place-items-center">
        <LiquidCluster
          expanded={open}
          className="absolute inset-0 text-card drop-shadow-lg"
        />
        <button
          ref={trigger}
          type="button"
          className="focus-ring state-transition absolute grid size-14 place-items-center rounded-full text-brand-ink outline-none aria-expanded:top-full aria-expanded:size-10 aria-expanded:bg-card aria-expanded:text-foreground"
          aria-label={open ? "Cancel" : "React"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Current
            size={open ? 18 : 24}
            fill={open ? "none" : "currentColor"}
            aria-hidden="true"
          />
        </button>
        {open ? (
          <div className="relative flex">
            {choices.map(({ Icon, name }) => (
              <button
                type="button"
                key={name}
                aria-label={name}
                aria-pressed={name === selected.name}
                onClick={() => {
                  select({ Icon, name });
                  setOpen(false);
                  trigger.current?.focus();
                }}
                className="focus-ring state-transition grid size-10 place-items-center rounded-full text-foreground outline-none hover:bg-muted focus-visible:ring-inset aria-pressed:text-brand-ink"
              >
                <Icon
                  size={19}
                  aria-hidden="true"
                  fill={name === selected.name ? "currentColor" : "none"}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <span className="sr-only" role="status">
        {selected.name}
      </span>
    </div>
  );
}
