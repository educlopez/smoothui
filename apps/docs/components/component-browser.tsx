"use client";
import {
  type CatalogueEntry,
  type Change,
  searchEntries,
} from "@docs/lib/component-filters";
import { technologies, usesTechnology } from "@docs/lib/component-technologies";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@repo/shadcn-ui/components/ui/popover";
import { cn } from "@repo/shadcn-ui/lib/utils";
import Badge from "@repo/smoothui/components/badge";
import { usePathname } from "fumadocs-core/framework";
import type * as PageTree from "fumadocs-core/page-tree";
import {
  SidebarSeparator,
  useFolderDepth,
} from "fumadocs-ui/components/sidebar/base";
import {
  IconChevronDownFill24,
  IconMagnifierFill24,
  IconSliders2Fill24,
  IconXmarkFill24,
} from "nucleo-core-fill-24";
import { createContext, type ReactNode, use, useMemo, useState } from "react";

interface Filter {
  categories: string[];
  category: string;
  change: Change | "";
  collapsed: Set<string>;
  filtered: boolean;
  groups: Set<string>;
  query: string;
  sectionByUrl: Map<string, string>;
  setCategory: (value: string) => void;
  setChange: (value: Change | "") => void;
  setQuery: (value: string) => void;
  setTechnology: (value: string) => void;
  technology: string;
  toggleGroup: (name: string) => void;
  visible: Set<string>;
}
const Filters = createContext<Filter | null>(null);
const Changes = createContext(new Map<string, Change>());
export const useComponentChanges = () => use(Changes);
export function useComponentFilter() {
  return use(Filters);
}
const prefix = "/docs/components/";
// Charts are catalogue entries too: same slugs, same New/Updated badges, but
// their own section, so they stay out of the component sidebar filters.
const badgePrefixes = [prefix, "/docs/charts/"] as const;
export function ComponentBrowser({
  entries,
  chartEntries = [],
  children,
}: {
  entries: CatalogueEntry[];
  chartEntries?: CatalogueEntry[];
  children: ReactNode;
}) {
  const path = usePathname();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [technology, setTechnology] = useState("");
  const [change, setChange] = useState<Change | "">("");
  const [collapsed, setCollapsed] = useState(() => new Set<string>());
  const sectionByUrl = useMemo(() => {
    const sections = new Map(entries.map((e) => [prefix + e.slug, e.category]));
    sections.set("/docs/components", "Guide");
    return sections;
  }, [entries]);
  const active = path === "/docs/components" || path.startsWith(prefix);
  const changes = useMemo(
    () =>
      new Map(
        [...entries, ...chartEntries].flatMap((e) =>
          e.change ? [[e.slug, e.change] as const] : [],
        ),
      ),
    [entries, chartEntries],
  );
  const value = useMemo(() => {
    if (!active) {
      return null;
    }
    const matches = searchEntries(entries, category, query).filter(
      (e) =>
        (!change || e.change === change) &&
        (!technology || usesTechnology(e.slug, technology)),
    );
    return {
      categories: [
        "Apple",
        ...Array.from(new Set(entries.map((e) => e.category))).sort(),
      ],
      category,
      change,
      collapsed,
      filtered: Boolean(query.trim() || category || technology || change),
      groups: new Set(matches.map((e) => e.category)),
      query,
      sectionByUrl,
      setCategory,
      setChange,
      setQuery,
      setTechnology,
      technology,
      toggleGroup(name: string) {
        setCollapsed((previous) => {
          const next = new Set(previous);
          if (!next.delete(name)) {
            next.add(name);
          }
          return next;
        });
      },
      visible: new Set(matches.map((e) => prefix + e.slug)),
    };
  }, [
    entries,
    active,
    category,
    query,
    technology,
    change,
    collapsed,
    sectionByUrl,
  ]);
  return (
    <Changes value={changes}>
      <Filters value={value}>{children}</Filters>
    </Changes>
  );
}

const updates = ["New", "Updated"] as const;
const choice =
  "state-transition focus-ring min-h-10 rounded-md px-2 text-sm outline-none aria-[pressed=false]:hover:bg-muted focus-visible:ring-inset aria-pressed:bg-foreground aria-pressed:text-background md:min-h-8";

function revealCategory(button: HTMLButtonElement | null) {
  const list = button?.parentElement;
  if (button && list) {
    list.scrollTop =
      button.offsetTop - (list.clientHeight - button.offsetHeight) / 2;
  }
}

function FilterPanel({ filter }: { filter: Filter }) {
  const {
    category,
    setCategory,
    technology,
    setTechnology,
    change,
    setChange,
  } = filter;
  return (
    <PopoverContent
      align="end"
      collisionPadding={12}
      sideOffset={8}
      aria-label="Component filters"
      className="overlay-surface z-[80] grid max-h-[var(--radix-popover-content-available-height)] w-72 max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto rounded-xl p-3 motion-reduce:animate-none"
    >
      <div className="flex items-center justify-between">
        <span className="font-medium text-sm">Filters</span>
        <button
          type="button"
          className="focus-ring state-transition min-h-10 rounded-md px-2 text-muted-foreground text-xs outline-none hover:text-foreground disabled:opacity-50 md:min-h-7"
          disabled={!(category || technology || change)}
          onClick={() => {
            setCategory("");
            setTechnology("");
            setChange("");
          }}
        >
          Reset filters
        </button>
      </div>
      <fieldset>
        <legend className="mb-1 text-muted-foreground text-xs">Category</legend>
        <div className="relative grid max-h-36 overflow-y-auto overscroll-contain rounded-lg border border-border p-1">
          {["", ...filter.categories].map((value) => (
            <button
              type="button"
              key={value}
              ref={category === value ? revealCategory : undefined}
              className={cn(choice, "text-start")}
              aria-pressed={category === value}
              onClick={() => setCategory(category === value ? "" : value)}
            >
              {value || "All categories"}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-1">
        <legend className="mb-1 text-muted-foreground text-xs">
          Technology
        </legend>
        {technologies.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={cn(choice, "border border-border")}
            aria-pressed={technology === id}
            onClick={() => setTechnology(technology === id ? "" : id)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-1">
        <legend className="mb-1 text-muted-foreground text-xs">Status</legend>
        {updates.map((value) => (
          <button
            key={value}
            type="button"
            className={cn(choice, "border border-border")}
            aria-pressed={change === value}
            onClick={() => setChange(change === value ? "" : value)}
          >
            {value}
          </button>
        ))}
      </fieldset>
    </PopoverContent>
  );
}

export function ComponentFilters() {
  const filter = useComponentFilter();
  if (!filter) {
    return null;
  }
  const {
    category,
    query,
    setCategory,
    setQuery,
    visible,
    filtered,
    technology,
    change,
  } = filter;
  const chips = [
    { label: category, remove: () => setCategory("") },
    {
      label: technologies.find((t) => t.id === technology)?.label,
      remove: () => filter.setTechnology(""),
    },
    { label: change, remove: () => filter.setChange("") },
  ].filter((chip) => chip.label);
  return (
    <div data-component-filters="" className="grid gap-2 px-4 py-4">
      <div className="flex gap-2">
        <label className="relative flex min-w-0 flex-1 items-center">
          <IconMagnifierFill24
            aria-hidden="true"
            size={15}
            className="pointer-events-none absolute left-2.5 text-muted-foreground"
          />
          <input
            type="search"
            aria-label="Search components"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Search"
            className="focus-ring state-transition h-(--sui-control) w-full min-w-0 rounded-md border border-input bg-card pr-2 pl-8 text-base text-foreground shadow-xs outline-none placeholder:text-muted-foreground md:text-sm"
          />
        </label>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={
                chips.length ? `Filters, ${chips.length} active` : "Filters"
              }
              title="Filters"
              className="focus-ring state-transition relative grid size-(--sui-control) shrink-0 place-items-center rounded-md border border-input bg-card text-muted-foreground shadow-xs outline-none hover:bg-muted hover:text-foreground data-[state=open]:bg-primary"
            >
              <IconSliders2Fill24 aria-hidden="true" size={16} />
              {chips.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-foreground font-medium text-background text-xs leading-none"
                >
                  {chips.length}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <FilterPanel filter={filter} />
        </Popover>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {chips.map(({ label, remove }) => (
            <button
              key={label}
              type="button"
              aria-label={`Remove ${label} filter`}
              onClick={remove}
              className="focus-ring state-transition flex min-h-(--sui-control) items-center gap-1 rounded-md bg-primary px-2 text-primary-foreground text-xs outline-none hover:bg-muted"
            >
              {label}
              <IconXmarkFill24 aria-hidden="true" size={12} />
            </button>
          ))}
        </div>
      )}
      {Boolean(filtered) && (
        <span className="pl-1 text-muted-foreground text-xs" role="status">
          {visible.size === 0
            ? "No results"
            : `${visible.size} ${visible.size === 1 ? "result" : "results"}`}
        </span>
      )}
    </div>
  );
}
export function ComponentSeparator({ item }: { item: PageTree.Separator }) {
  const filter = useComponentFilter();
  const depth = useFolderDepth();
  const name = String(item.name);
  const collapsible = filter && !filter.filtered;
  if (
    filter?.filtered &&
    (filter.category || !filter.groups.has(String(item.name)))
  ) {
    return null;
  }
  return (
    <SidebarSeparator
      className={cn(
        "mt-6 mb-1.5 inline-flex items-center gap-2 px-2 empty:mb-0 [&_svg:first-child]:size-4 [&_svg]:shrink-0",
        collapsible && "w-full",
        depth === 0 && "first:mt-0",
      )}
      style={{ paddingInlineStart: `calc(${2 + depth * 3} * var(--spacing))` }}
    >
      {collapsible ? (
        <button
          aria-expanded={!filter.collapsed.has(name)}
          className="focus-ring state-transition -mx-2 flex min-h-10 flex-1 items-center gap-2 rounded-lg px-2 text-start uppercase tracking-[inherit] outline-none hover:text-foreground md:min-h-7"
          onClick={() => filter.toggleGroup(name)}
          type="button"
        >
          {item.icon}
          {item.name}
          <IconChevronDownFill24
            aria-hidden="true"
            size={12}
            className={cn(
              "ms-auto size-3 text-muted-foreground/75 motion-safe:transition-transform",
              filter.collapsed.has(name) && "-rotate-90",
            )}
          />
        </button>
      ) : (
        <>
          {item.icon}
          {item.name}
        </>
      )}
    </SidebarSeparator>
  );
}
export function ChangeBadge({
  href,
  card = false,
}: {
  href?: string;
  card?: boolean;
}) {
  const changes = useComponentChanges();
  const section = badgePrefixes.find((entry) => href?.startsWith(entry));
  const change =
    href && section ? changes.get(href.slice(section.length)) : undefined;
  if (!change) {
    return null;
  }
  return (
    <Badge
      data-change={change}
      className={cn(
        "docs-change-badge pointer-events-none self-center leading-none tracking-normal",
        card ? "absolute top-3 left-3 z-10" : "ml-auto text-[11px]",
      )}
    >
      <span>{change}</span>
    </Badge>
  );
}
