"use client";

import { Icon as BrandMark } from "@docs/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@repo/shadcn-ui/components/ui/tooltip";
import { useTheme } from "next-themes";
import {
  IconLaptopFill24,
  IconMoonFill24,
  IconSunFill24,
} from "nucleo-core-fill-24";
import { useEffect, useId, useState } from "react";

const modes = [
  { Icon: IconLaptopFill24, id: "system", label: "System" },
  { Icon: IconSunFill24, id: "light", label: "Light" },
  { Icon: IconMoonFill24, id: "dark", label: "Dark" },
] as const;

export function FooterControls() {
  const name = useId();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <fieldset className="flex rounded-full ring-1 ring-border">
        <legend className="sr-only">Display theme</legend>
        {modes.map(({ id, Icon, label }) => (
          <label key={id} title={label} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={id}
              aria-label={label}
              className="peer sr-only"
              checked={id === (mounted ? (theme ?? "system") : "system")}
              onChange={() => setTheme(id)}
            />
            <span className="state-transition relative grid pointer-coarse:size-10 size-6 place-items-center rounded-full text-muted-foreground/75 hover:text-foreground peer-checked:z-10 peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-sm peer-checked:ring-1 peer-checked:ring-input peer-focus-visible:z-20 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/80">
              <Icon aria-hidden size={15} />
            </span>
          </label>
        ))}
      </fieldset>
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            href="/home.md"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring state-transition grid pointer-coarse:size-10 size-6 place-items-center rounded-sm text-muted-foreground/75 outline-none hover:text-foreground focus-visible:text-foreground"
          >
            <span className="sr-only">
              View as AI agent (opens in a new tab)
            </span>
            <BrandMark bare className="size-4" />
          </a>
        </TooltipTrigger>
        <TooltipContent side="top">View as Agent</TooltipContent>
      </Tooltip>
    </div>
  );
}
