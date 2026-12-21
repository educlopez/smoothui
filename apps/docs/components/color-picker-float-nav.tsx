"use client";

import {
  applyColorPalette,
  COLOR_STORAGE_KEY,
  persistColorPalette,
} from "@docs/app/lib/color-palette";
import { THEME_PALETTES } from "@docs/lib/registry-themes";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { Check } from "lucide-react";
import { useTheme } from "next-themes";
import {
  IconLaptopFill24,
  IconMoonFill24,
  IconSunFill24,
} from "nucleo-core-fill-24";
import { useEffect, useState } from "react";
import type { FloatPanelTrigger } from "./float-nav";

type Appearance = "system" | "dark" | "light";

const APPEARANCES: {
  id: Appearance;
  label: string;
  icon: typeof IconSunFill24;
}[] = [
  { icon: IconLaptopFill24, id: "system", label: "System" },
  { icon: IconMoonFill24, id: "dark", label: "Dark" },
  { icon: IconSunFill24, id: "light", label: "Light" },
];

export function useColorPickerFloatNav({
  open,
  panelId,
  onToggle,
}: FloatPanelTrigger) {
  const [candy, setCandy] = useState(THEME_PALETTES[0].primary);
  const [candySecondary, setCandySecondary] = useState(
    THEME_PALETTES[0].secondary,
  );

  useEffect(() => {
    const savedColors = localStorage.getItem(COLOR_STORAGE_KEY);
    if (savedColors) {
      try {
        const parsed = JSON.parse(savedColors);
        setCandy(parsed.candy);
        setCandySecondary(parsed.candySecondary);
        applyColorPalette(parsed.candy, parsed.candySecondary);
      } catch {
        // Ignore corrupt storage
      }
    }
  }, []);

  const pickPalette = (primary: string, secondary: string) => {
    setCandy(primary);
    setCandySecondary(secondary);
    applyColorPalette(primary, secondary);
    persistColorPalette(primary, secondary);
  };

  const activePalette = THEME_PALETTES.find(
    (palette) =>
      palette.primary === candy && palette.secondary === candySecondary,
  );

  return {
    content: (
      <div className="flex w-[min(17rem,calc(100vw-3rem))] flex-col gap-1.5 p-1">
        <fieldset className="grid grid-cols-6 gap-0.5">
          <legend className="sr-only">Accent color</legend>
          {THEME_PALETTES.map((palette) => {
            const selected = palette.name === activePalette?.name;
            return (
              <button
                aria-label={palette.label}
                aria-pressed={selected}
                className="focus-ring state-transition grid min-h-10 min-w-0 cursor-pointer place-items-center rounded-md border border-transparent px-1 outline-none hover:bg-muted aria-pressed:border-foreground/30 aria-pressed:bg-muted"
                key={palette.name}
                onClick={() => pickPalette(palette.primary, palette.secondary)}
                title={palette.label}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="relative grid h-5 w-full place-items-center overflow-hidden rounded-[4px] ring-1 ring-white/10 ring-inset"
                  style={{
                    background: `linear-gradient(125deg, ${palette.primary} 58%, ${palette.secondary} 58%)`,
                  }}
                >
                  {selected ? (
                    <span className="grid size-3.5 place-items-center rounded-sm bg-popover/90 text-popover-foreground">
                      <Check className="size-2.5" strokeWidth={2.5} />
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </fieldset>
      </div>
    ),
    trigger: (
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label="Open color settings"
        className="float-trigger"
        onClick={onToggle}
        type="button"
      >
        <span
          aria-hidden="true"
          className="size-4 rounded-full ring-1 ring-foreground/15 ring-inset"
          style={{
            background: `linear-gradient(125deg, ${candy} 58%, ${candySecondary} 58%)`,
          }}
        />
        <span aria-hidden="true" className="hidden sm:inline">
          Color
        </span>
      </button>
    ),
  };
}

export function useThemeFloatNav({
  open,
  panelId,
  onToggle,
}: FloatPanelTrigger) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const isKnownAppearance = theme === "light" || theme === "dark";
  const appearance: Appearance =
    mounted && isKnownAppearance ? theme : "system";

  useEffect(() => {
    setMounted(true);
  }, []);
  const ThemeIcon =
    APPEARANCES.find((option) => option.id === appearance)?.icon ??
    IconLaptopFill24;

  return {
    content: (
      <div className="flex w-[min(17rem,calc(100vw-3rem))] flex-col gap-1.5 p-1">
        <fieldset className="grid grid-cols-3 gap-0.5 rounded-md bg-muted p-0.5">
          <legend className="sr-only">Appearance</legend>
          {APPEARANCES.map((option) => {
            const selected = appearance === option.id;
            const Icon = option.icon;
            return (
              <button
                aria-label={option.label}
                aria-pressed={selected}
                className={cn(
                  "focus-ring state-transition inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded px-1 font-medium text-xs outline-none",
                  selected
                    ? "bg-[var(--portfolio-float-selected,var(--accent))] text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
                key={option.id}
                onClick={() => setTheme(option.id)}
                type="button"
              >
                <Icon size={12} />
                {option.label}
              </button>
            );
          })}
        </fieldset>
      </div>
    ),
    trigger: (
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-label="Open theme settings"
        className="float-trigger"
        onClick={onToggle}
        type="button"
      >
        <ThemeIcon aria-hidden="true" size={16} />
        <span aria-hidden="true" className="hidden sm:inline">
          Theme
        </span>
      </button>
    ),
  };
}
