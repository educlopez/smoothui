"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@repo/shadcn-ui/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { cn } from "@repo/smoothui-utils";
import {
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "@repo/smoothui/lib/animation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  IconCheckFill24,
  IconChevronDownFill24,
  IconMagnifierFill24,
  IconXmarkFill24,
} from "nucleo-core-fill-24";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { CatalogueColumns } from "./catalogue-grid";

export type CatalogueSort = "newest" | "name";

const FADE = { duration: 0.2, ease: EASE_OUT };

// Option radius: the bar's radius minus its 2px of padding.
const TAB =
  "focus-ring state-transition relative isolate inline-flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[calc(var(--radius-xl)-2px)] px-3 font-medium text-background/70 text-sm outline-none hover:text-background focus-visible:ring-inset aria-pressed:text-foreground";

const CONTROL =
  "focus-ring state-transition inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[calc(var(--radius-xl)-2px)] px-2.5 font-medium text-foreground text-sm outline-none hover:bg-card focus-visible:ring-inset aria-pressed:bg-card aria-pressed:shadow-sm data-[state=open]:bg-card";

/** The fill of the selected option. It slides from the previous one. */
function SlidingFill({ className, id }: { className: string; id: string }) {
  const reduceMotion = useReducedMotion();
  // Motion only keeps corners round while resizing if the radius is a number,
  // so read the option's token-driven radius once mounted.
  const [radius, setRadius] = useState(12);
  return (
    <motion.span
      aria-hidden="true"
      className={cn("absolute inset-0 -z-10", className)}
      layoutId={id}
      ref={(node) => {
        if (node?.parentElement) {
          setRadius(
            Number.parseFloat(
              getComputedStyle(node.parentElement).borderTopLeftRadius,
            ),
          );
        }
      }}
      style={{ borderRadius: radius }}
      transition={reduceMotion ? DURATION_INSTANT : SPRING_DEFAULT}
    />
  );
}

/** Control text that changes with the selection. */
function SwapLabel({ children }: { children: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        animate={{ opacity: 1, y: 0 }}
        className="inline-block"
        exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
        key={children}
        transition={reduceMotion ? DURATION_INSTANT : FADE}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

const CHEVRON =
  "duration-200 ease-out group-data-[state=open]:rotate-180 motion-safe:transition-transform";
const GROUP = "flex items-center gap-0.5 rounded-xl bg-muted p-0.5";

export interface CatalogueTab {
  id: string | null;
  label: string;
}

export function CatalogueToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

export function CatalogueTabs({
  active,
  label,
  onChange,
  tabs,
}: {
  active: string | null;
  label: string;
  onChange: (id: string | null) => void;
  tabs: CatalogueTab[];
}) {
  const fillId = useId();

  return (
    <motion.nav
      layoutScroll
      aria-label={label}
      className="mr-auto flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-foreground p-0.5 [scrollbar-width:none]"
    >
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            aria-pressed={selected}
            className={TAB}
            key={tab.label}
            onClick={() => onChange(tab.id)}
            type="button"
          >
            {selected ? (
              <SlidingFill className="bg-background" id={fillId} />
            ) : null}
            {tab.label}
          </button>
        );
      })}
    </motion.nav>
  );
}

export function CatalogueControls({ children }: { children: ReactNode }) {
  return (
    <div className={cn(GROUP, "ml-auto max-w-full flex-wrap max-sm:w-full")}>
      {children}
    </div>
  );
}

const DEBOUNCE_MS = 120;

export function CatalogueSearch({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (query: string) => void;
  value: string;
}) {
  const [draft, setDraft] = useState(value);
  const reduceMotion = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (query: string, delay: number) => {
    setDraft(query);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(query), delay);
  };

  return (
    <div className="group relative w-full sm:w-44">
      <IconMagnifierFill24
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground transition-colors duration-150 ease-out group-focus-within:text-foreground"
        size={14}
      />
      <input
        aria-label={label}
        className="focus-ring state-transition h-9 w-full rounded-[calc(var(--radius-xl)-2px)] bg-transparent pr-9 pl-8 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:bg-card md:text-sm"
        onChange={(event) => update(event.target.value, DEBOUNCE_MS)}
        placeholder="Search"
        ref={input}
        type="text"
        value={draft}
      />
      <AnimatePresence initial={false}>
        {draft ? (
          <motion.button
            animate={{ opacity: 1, scale: 1 }}
            aria-label="Clear search"
            className="focus-ring absolute top-0 right-0 grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground"
            exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.95 }}
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.95 }}
            onClick={() => {
              update("", 0);
              input.current?.focus();
            }}
            transition={reduceMotion ? DURATION_INSTANT : FADE}
            type="button"
          >
            <IconXmarkFill24 aria-hidden="true" size={14} />
          </motion.button>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function NewToggle({
  count,
  onChange,
  pressed,
}: {
  count: number;
  onChange: (pressed: boolean) => void;
  pressed: boolean;
}) {
  return (
    <button
      aria-pressed={pressed}
      className={CONTROL}
      onClick={() => onChange(!pressed)}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full bg-brand duration-200 ease-out motion-safe:transition-transform",
          pressed && "scale-150",
        )}
      />
      New
      <span className="text-muted-foreground tabular-nums">{count}</span>
    </button>
  );
}

const SORTS: { label: string; value: CatalogueSort }[] = [
  { label: "Newest", value: "newest" },
  { label: "Name", value: "name" },
];

export function SortMenu({
  onChange,
  value,
}: {
  onChange: (sort: CatalogueSort) => void;
  value: CatalogueSort;
}) {
  const current = SORTS.find((sort) => sort.value === value)?.label;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Sort by: ${current}`}
          className={cn(CONTROL, "group")}
          type="button"
        >
          <SwapLabel>{current ?? ""}</SwapLabel>
          <IconChevronDownFill24
            aria-hidden="true"
            className={CHEVRON}
            size={12}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="overlay-surface rounded-xl motion-reduce:animate-none"
        sideOffset={8}
      >
        <DropdownMenuRadioGroup
          onValueChange={(next) => onChange(next as CatalogueSort)}
          value={value}
        >
          {SORTS.map((sort) => (
            <DropdownMenuRadioItem
              className="min-h-10 rounded-lg"
              key={sort.value}
              value={sort.value}
            >
              {sort.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const VISUAL = new Set([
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
const isAi = (name: string) => name === "AI" || name.startsWith("AI ·");

export function CategoryMenu({
  active,
  categories,
  counts,
  onChange,
}: {
  active: string | null;
  categories: string[];
  counts: Map<string, number>;
  onChange: (category: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const groups = [
    {
      items: categories.filter((name) => !(VISUAL.has(name) || isAi(name))),
      title: "Product UI",
    },
    {
      items: categories.filter((name) => VISUAL.has(name)),
      title: "Visual & motion",
    },
    { items: categories.filter(isAi), title: "AI" },
  ];

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          className={cn(CONTROL, "group", active && "bg-card shadow-sm")}
          type="button"
        >
          <SwapLabel>{active ?? "Category"}</SwapLabel>
          <IconChevronDownFill24
            aria-hidden="true"
            className={CHEVRON}
            size={12}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Component categories"
        className="overlay-surface grid max-h-[var(--radix-popover-content-available-height)] w-[min(42rem,calc(100vw-1.5rem))] gap-3 overflow-y-auto rounded-2xl p-3 motion-reduce:animate-none sm:grid-cols-3"
        collisionPadding={12}
        sideOffset={8}
      >
        {groups.map(({ items, title }) => (
          <fieldset className="min-w-0" key={title}>
            <legend className="px-2 py-1 font-medium text-muted-foreground text-xs">
              {title}
            </legend>
            {items.map((name) => (
              <button
                aria-pressed={active === name}
                className="focus-ring state-transition flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm outline-none hover:bg-accent aria-pressed:bg-accent"
                key={name}
                onClick={() => {
                  onChange(active === name ? null : name);
                  setOpen(false);
                }}
                type="button"
              >
                {name}
                {active === name ? (
                  <IconCheckFill24 aria-hidden="true" size={14} />
                ) : null}
                <span className="ml-auto text-muted-foreground text-xs tabular-nums">
                  {counts.get(name) ?? 0}
                </span>
              </button>
            ))}
          </fieldset>
        ))}
      </PopoverContent>
    </Popover>
  );
}

const DENSITIES = [
  { bars: ["a", "b", "c"], columns: 3, label: "Three columns" },
  { bars: ["a", "b"], columns: 2, label: "Two columns" },
] as const;

/** Only offered where three columns fit. */
export function DensityToggle({
  onChange,
  value,
}: {
  onChange: (columns: CatalogueColumns) => void;
  value: CatalogueColumns;
}) {
  const fillId = useId();
  return (
    <fieldset aria-label="Columns" className={cn(GROUP, "max-xl:hidden")}>
      {DENSITIES.map(({ bars, columns, label }) => (
        <button
          aria-label={label}
          aria-pressed={value === columns}
          className={cn(
            CONTROL,
            "relative isolate w-9 justify-center px-0 text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-transparent aria-pressed:text-foreground aria-pressed:shadow-none",
          )}
          key={columns}
          onClick={() => onChange(columns)}
          type="button"
        >
          {value === columns ? (
            <SlidingFill className="bg-card shadow-sm" id={fillId} />
          ) : null}
          <span aria-hidden="true" className="flex h-3.5 w-4 gap-0.5">
            {bars.map((bar) => (
              <span className="flex-1 rounded-xs bg-current" key={bar} />
            ))}
          </span>
        </button>
      ))}
    </fieldset>
  );
}
