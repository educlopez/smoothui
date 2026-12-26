"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useTheme } from "next-themes";
import {
  IconMagnifierFill24,
  IconMoonFill24,
  IconSunFill24,
} from "nucleo-core-fill-24";
import { useId, useState } from "react";
import { useColorPickerFloatNav } from "./color-picker-float-nav";

function BlogThemeSettings() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const theme = useColorPickerFloatNav({
    onToggle: () => undefined,
    open,
    panelId,
  });
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>{theme.trigger}</PopoverTrigger>
      <PopoverContent
        aria-label="Theme settings"
        className="overlay-surface w-auto rounded-xl p-0"
        id={panelId}
        side="top"
        sideOffset={12}
      >
        {theme.content}
      </PopoverContent>
    </Popover>
  );
}

function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");

  return (
    <button
      aria-label="Theme Switcher"
      className="float-trigger grid size-9! cursor-pointer place-items-center p-0!"
      onClick={toggleTheme}
      type="button"
    >
      <IconSunFill24
        aria-hidden="true"
        className="hidden dark:block"
        size={16}
      />
      <IconMoonFill24 aria-hidden="true" className="dark:hidden" size={16} />
    </button>
  );
}

function SearchButton() {
  const { setOpenSearch } = useSearchContext();

  return (
    <button
      aria-label="Search"
      className="float-trigger grid size-9! cursor-pointer place-items-center p-0!"
      onClick={() => setOpenSearch(true)}
      type="button"
    >
      <IconMagnifierFill24 size={16} />
    </button>
  );
}

export function BlogFloatNav() {
  return (
    <nav
      aria-label="Floating Navigation"
      className="fixed bottom-4 left-1/2 z-50 flex w-fit -translate-x-1/2 flex-row items-center justify-center whitespace-nowrap rounded-full border border-foreground/10 bg-background/75 px-1 py-1 text-foreground shadow-sm backdrop-blur-xl [@media(max-height:28rem)]:relative [@media(max-height:28rem)]:bottom-auto [@media(max-height:28rem)]:my-4"
    >
      <div className="flex items-center gap-0.5">
        <SearchButton />
        <ThemeSwitch />
        <BlogThemeSettings />
      </div>
    </nav>
  );
}
