"use client";
import type { CatalogueEntry, Change } from "@docs/lib/component-filters";
import { cn } from "@repo/shadcn-ui/lib/utils";
import Badge from "@repo/smoothui/components/badge";
import { usePathname } from "fumadocs-core/framework";
import type * as PageTree from "fumadocs-core/page-tree";
import {
  SidebarSeparator,
  useFolderDepth,
} from "fumadocs-ui/components/sidebar/base";
import { IconChevronDownFill24 } from "nucleo-core-fill-24";
import { createContext, type ReactNode, use, useMemo, useState } from "react";

interface SidebarGroups {
  collapsed: Set<string>;
  sectionByUrl: Map<string, string>;
  toggle: (name: string) => void;
}
const Groups = createContext<SidebarGroups | null>(null);
const Changes = createContext(new Map<string, Change>());
export const useComponentChanges = () => use(Changes);
/** The component sidebar's folding groups; null in every other section. */
export const useSidebarGroups = () => use(Groups);
const prefix = "/docs/components/";
// Charts are catalogue entries too: same slugs, same New/Updated badges, but
// their own section, so they stay out of the component sidebar groups.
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
  const groups = useMemo(
    () =>
      active
        ? {
            collapsed,
            sectionByUrl,
            toggle(name: string) {
              setCollapsed((previous) => {
                const next = new Set(previous);
                if (!next.delete(name)) {
                  next.add(name);
                }
                return next;
              });
            },
          }
        : null,
    [active, collapsed, sectionByUrl],
  );
  return (
    <Changes value={changes}>
      <Groups value={groups}>{children}</Groups>
    </Changes>
  );
}

export function ComponentSeparator({ item }: { item: PageTree.Separator }) {
  const groups = useSidebarGroups();
  const depth = useFolderDepth();
  const name = String(item.name);
  return (
    <SidebarSeparator
      className={cn(
        "mt-6 mb-1.5 inline-flex items-center gap-2 px-2 empty:mb-0 [&_svg:first-child]:size-4 [&_svg]:shrink-0",
        groups && "w-full",
        depth === 0 && "first:mt-0",
      )}
      style={{ paddingInlineStart: `calc(${2 + depth * 3} * var(--spacing))` }}
    >
      {groups ? (
        <button
          aria-expanded={!groups.collapsed.has(name)}
          className="focus-ring state-transition -mx-2 flex min-h-10 flex-1 items-center gap-2 rounded-lg px-2 text-start uppercase tracking-[inherit] outline-none hover:text-foreground md:min-h-7"
          onClick={() => groups.toggle(name)}
          type="button"
        >
          {item.icon}
          {item.name}
          <IconChevronDownFill24
            aria-hidden="true"
            size={12}
            className={cn(
              "ms-auto size-3 text-muted-foreground/75 motion-safe:transition-transform",
              groups.collapsed.has(name) && "-rotate-90",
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
export function ChangeBadge({ href }: { href?: string }) {
  const changes = useComponentChanges();
  const section = badgePrefixes.find((entry) => href?.startsWith(entry));
  const change =
    href && section ? changes.get(href.slice(section.length)) : undefined;
  return change ? (
    <CatalogueBadge change={change} className="ml-auto text-[11px]" />
  ) : null;
}

export function CatalogueBadge({
  change,
  className,
}: {
  change: Change;
  className?: string;
}) {
  return (
    <Badge
      data-change={change}
      className={cn(
        "docs-change-badge pointer-events-none self-center leading-none tracking-normal",
        className,
      )}
    >
      <span>{change}</span>
    </Badge>
  );
}
