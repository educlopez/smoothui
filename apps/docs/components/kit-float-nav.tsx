"use client";

import { COLOR_STORAGE_KEY } from "@docs/app/lib/color-palette";
import {
  type PackageManager,
  usePackageManager,
} from "@docs/hooks/use-package-manager";
import { prettify, useKit } from "@docs/lib/kit-context";
import { THEME_PALETTES } from "@docs/lib/registry-themes";
import { STARTER_KITS } from "@docs/lib/starter-kits";
import { cn } from "@repo/shadcn-ui/lib/utils";
import ButtonCopy from "@repo/smoothui/components/button-copy";
import { track } from "@vercel/analytics";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { Package, PackageOpen } from "lucide-react";
import {
  IconChartBarTrendUpFill24,
  IconCheckFill24,
  IconDotsLoaderFill24,
  IconLayersFill24,
  IconMobile2Fill24,
  IconRefresh2Fill24,
  IconRocketFill24,
  IconShareLeft3Fill24,
  IconXmarkFill24,
} from "nucleo-core-fill-24";
import { useEffect, useState } from "react";
import type { FloatPanelTrigger } from "./float-nav";

const KIT_ICON: Record<string, typeof IconLayersFill24> = {
  dashboard: IconChartBarTrendUpFill24,
  ios: IconMobile2Fill24,
  landing: IconRocketFill24,
};

const PM_PREFIX: Record<PackageManager, string> = {
  bun: "bunx shadcn add",
  npm: "npx shadcn@latest add",
  pnpm: "pnpm dlx shadcn add",
  yarn: "yarn dlx shadcn add",
};

export function useKitFloatNav({ open, panelId, onToggle }: FloatPanelTrigger) {
  const { items, count, remove, removeMany, clear, addMany, message } =
    useKit();
  const [pm] = usePackageManager();
  // Theme comes from the float color picker (site palette), not the drawer.
  const [siteTheme, setSiteTheme] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    try {
      const raw = localStorage.getItem(COLOR_STORAGE_KEY);
      const candy = raw ? JSON.parse(raw).candy : null;
      const palette = THEME_PALETTES.find((p) => p.primary === candy);
      setSiteTheme(palette ? palette.name : null);
    } catch {
      setSiteTheme(null);
    }
  }, [open]);

  const themeArg = siteTheme ? `@smoothui/theme-${siteTheme} ` : "";
  const command = `${PM_PREFIX[pm]} ${themeArg}${items
    .map((i) => `@smoothui/${i.slug}`)
    .join(" ")}`;

  const shareUrl =
    typeof window === "undefined" || count === 0
      ? ""
      : `${window.location.origin}/docs/components?kit=${items
          .map((i) => i.slug)
          .join(",")}${siteTheme ? `&theme=${siteTheme}` : ""}`;

  const isKitActive = (slugs: string[]) =>
    slugs.every((slug) => items.some((i) => i.slug === slug));

  const toggleStarter = (id: string, slugs: string[]) => {
    if (isKitActive(slugs)) {
      removeMany(slugs);
    } else {
      track("bundle_starter_kit", { id });
      addMany(slugs.map((slug) => ({ slug, title: prettify(slug) })));
    }
  };

  return {
    content: (
      <div className="flex w-[min(27rem,calc(100vw-3rem))] flex-col gap-2 p-1">
        <fieldset className="min-w-0">
          <legend className="mb-1 px-1 text-muted-foreground text-xs">
            Starter kits
          </legend>
          <div className="grid grid-cols-3 gap-1">
            {STARTER_KITS.map((kit) => {
              const active = isKitActive(kit.slugs);
              const Icon = KIT_ICON[kit.id] ?? IconLayersFill24;
              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    "focus-ring state-transition relative flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-border px-1 py-1.5 text-center text-xs outline-none hover:bg-muted",
                    active && "bg-muted text-foreground"
                  )}
                  key={kit.id}
                  onClick={() => toggleStarter(kit.id, kit.slugs)}
                  title={kit.description}
                  type="button"
                >
                  <Icon aria-hidden="true" size={15} />
                  <span>{kit.label}</span>
                  {active ? (
                    <IconCheckFill24
                      aria-hidden="true"
                      className="absolute top-1 right-1 size-3 text-brand-ink"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </fieldset>

        {count > 0 ? (
          <section className="border-border border-t pt-2">
            <h3 className="px-1 text-muted-foreground text-xs">
              Selected ({count})
            </h3>
            <ul>
              {items.map((item) => (
                <li
                  className="flex items-center justify-between gap-2 border-border/60 border-b px-1 last:border-0"
                  key={item.slug}
                >
                  <span className="truncate text-sm">{item.title}</span>
                  <button
                    aria-label={`Remove ${item.title} from bundle`}
                    className="focus-ring state-transition relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none after:absolute after:-inset-1 hover:bg-muted hover:text-foreground"
                    onClick={() => remove(item.slug)}
                    type="button"
                  >
                    <IconXmarkFill24 aria-hidden="true" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="flex items-center gap-2 rounded-md border border-border border-dashed px-2 py-1.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"
            >
              <PackageOpen className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="font-medium text-foreground text-xs">
                Your bundle is empty
              </p>
              <p className="text-muted-foreground text-xs">
                Add a component or choose a starter kit.
              </p>
            </div>
          </div>
        )}

        {/* Command + actions — same Shiki shell as Installer on component pages */}
        {count > 0 && (
          <div className="border-border border-t pt-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                Install command
              </span>
              {siteTheme ? (
                <span className="text-muted-foreground text-xs">
                  incl. {siteTheme} theme
                </span>
              ) : null}
            </div>
            <div className="overflow-hidden rounded-lg border border-border">
              <div className="[&_figure]:!my-0 [&_figure]:!rounded-none [&_pre]:!rounded-none relative bg-fd-card pr-14 [&_code]:break-all [&_figure]:border-0 [&_pre]:whitespace-pre-wrap">
                <div
                  className="absolute top-2 right-2 z-10"
                  title="Copy install command"
                >
                  <ButtonCopy
                    className="size-9! min-h-9! min-w-9! rounded-md p-0!"
                    key={command}
                    loadingDuration={0}
                    loadingIcon={
                      <IconDotsLoaderFill24 className="size-3.5 animate-spin" />
                    }
                    onCopy={() => {
                      track("bundle_copy_command", {
                        count,
                        pm,
                        theme: siteTheme ?? "none",
                      });
                      navigator.clipboard.writeText(command);
                    }}
                    successIcon={<IconCheckFill24 className="size-3.5" />}
                  />
                </div>
                <DynamicCodeBlock
                  code={command}
                  codeblock={{ allowCopy: false }}
                  lang="bash"
                />
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button
                className="focus-ring state-transition inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs outline-none hover:bg-muted"
                onClick={() => {
                  track("bundle_share", { count });
                  navigator.clipboard.writeText(shareUrl);
                }}
                title={shareUrl}
                type="button"
              >
                <IconShareLeft3Fill24 size={13} />
                Copy share link
              </button>
              <button
                className="focus-ring state-transition inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-2 text-muted-foreground text-xs outline-none hover:bg-muted hover:text-destructive"
                onClick={() => {
                  track("bundle_clear", { count });
                  clear();
                }}
                type="button"
              >
                <IconRefresh2Fill24 size={13} />
                Clear all
              </button>
            </div>
          </div>
        )}
      </div>
    ),
    trigger: (
      <>
        <button
          aria-label={`Open install bundle (${count} selected)`}
          aria-controls={open ? panelId : undefined}
          aria-expanded={open}
          className="float-trigger relative"
          onClick={onToggle}
          type="button"
        >
          {/* A box, matching the "add to bundle" button on every preview:
            you fill a package, you do not stack layers. */}
          <Package aria-hidden="true" size={16} />
          <span aria-hidden="true" className="hidden sm:inline">
            Bundle
          </span>
          {count > 0 ? (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 flex h-3 min-w-3 items-center justify-center rounded-full bg-accent px-0.5 font-semibold text-[8px] text-accent-foreground leading-none ring-2 ring-popover sm:static sm:ml-0.5 sm:h-4 sm:min-w-4 sm:px-1 sm:text-[10px] sm:ring-0"
            >
              {count > 99 ? "99+" : String(count)}
            </span>
          ) : null}
        </button>

        {/* Announces bundle changes for screen reader users, independent of
          whether the drawer is currently open. */}
        <span aria-atomic="true" aria-live="polite" className="sr-only">
          {message}
        </span>
      </>
    ),
  };
}
