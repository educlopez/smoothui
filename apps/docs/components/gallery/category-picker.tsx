"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { cn } from "@repo/smoothui-utils";
import {
  IconAppleLogoFill24,
  IconCheckFill24,
  IconChevronDownFill24,
  IconCubeFill24,
  IconCursorFill24,
  IconGridFill24,
  IconImageFill24,
  IconLayersFill24,
  IconTextFill24,
  IconWindowFill24,
} from "nucleo-core-fill-24";
import { useState } from "react";

const shortcuts = [
  { Icon: IconWindowFill24, name: "Interface", visibility: "@2xl:flex" },
  { Icon: IconAppleLogoFill24, name: "Apple", visibility: "@xl:flex" },
  { Icon: IconLayersFill24, name: "Backgrounds", visibility: "@sm:flex" },
  { Icon: IconTextFill24, name: "Text", visibility: "@md:flex" },
  { Icon: IconImageFill24, name: "Image & Gallery", visibility: "@3xl:flex" },
  { Icon: IconCubeFill24, name: "3D & Tactile", visibility: "@5xl:flex" },
  { Icon: IconCursorFill24, name: "Cursor", visibility: "@6xl:flex" },
];
const effects = new Set([
  "HTML Canvas",
  "Backgrounds",
  "Text",
  "Image & Gallery",
  "3D & Tactile",
  "Cursor",
  "Materials",
  "Transitions",
  "Scroll",
  "Creative",
]);
const button =
  "focus-ring state-transition min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground";

export function CategoryPicker({
  categories,
  counts,
  active,
  onChange,
}: {
  categories: string[];
  counts: Map<string, number>;
  active: string | null;
  onChange: (category: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const groups = [
    {
      items: categories.filter(
        (c) => !(effects.has(c) || c.startsWith("AI ·")),
      ),
      title: "Product UI",
    },
    {
      items: categories.filter((c) => effects.has(c)),
      title: "Visual & motion",
    },
    { items: categories.filter((c) => c.startsWith("AI ·")), title: "AI" },
  ];
  return (
    <div className="@container">
      <div className="flex items-center gap-1">
        <button
          className={cn(button, "flex")}
          aria-pressed={!active}
          onClick={() => onChange(null)}
          type="button"
        >
          <IconGridFill24 aria-hidden="true" size={16} />
          All
        </button>
        {shortcuts
          .filter(({ name }) => categories.includes(name))
          .map(({ name, Icon, visibility }) => (
            <button
              key={name}
              type="button"
              className={cn(button, "hidden", visibility)}
              aria-pressed={active === name}
              onClick={() => onChange(name)}
            >
              <Icon aria-hidden="true" size={16} />
              {name}
            </button>
          ))}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                button,
                "ml-auto flex border border-border text-foreground data-[state=open]:bg-muted",
              )}
            >
              <span className="@sm:hidden">{active ?? "Categories"}</span>
              <span className="@sm:inline hidden">Categories</span>
              <IconChevronDownFill24 aria-hidden="true" size={14} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-label="Component categories"
            collisionPadding={12}
            sideOffset={8}
            className="overlay-surface grid max-h-[var(--radix-popover-content-available-height)] w-[min(42rem,calc(100vw-1.5rem))] gap-3 overflow-y-auto rounded-2xl p-3 motion-reduce:animate-none sm:grid-cols-3"
          >
            {groups.map(({ title, items }) => (
              <fieldset key={title} className="min-w-0">
                <legend className="px-2 py-1 font-medium text-muted-foreground text-xs">
                  {title}
                </legend>
                {items.map((name) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={active === name}
                    className="focus-ring state-transition flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm outline-none hover:bg-accent aria-pressed:bg-accent"
                    onClick={() => {
                      onChange(name);
                      setOpen(false);
                    }}
                  >
                    {name}
                    {active === name && (
                      <IconCheckFill24 size={14} aria-hidden="true" />
                    )}
                    <span className="ml-auto text-muted-foreground text-xs tabular-nums">
                      {counts.get(name) ?? 0}
                    </span>
                  </button>
                ))}
              </fieldset>
            ))}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
