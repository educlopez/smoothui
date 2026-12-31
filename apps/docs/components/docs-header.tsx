"use client";

import { BlurMagic } from "@docs/components/blurmagic/blurmagic";
import { ChangelogPopover } from "@docs/components/changelog-popover";
import { FloatingSiteMenu } from "@docs/components/landing/navbar/site-menu";
import { useScrolled } from "@docs/components/landing/navbar/use-scrolled";
import Logo from "@docs/components/logo";
import { cn } from "@repo/shadcn-ui/lib/utils";
import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useNotebookLayout } from "fumadocs-ui/layouts/notebook";
import { Search, Sidebar } from "lucide-react";
import { type ComponentProps, useEffect, useRef } from "react";

/**
 * The landing's floating menu, with the docs' own search and changelog at the
 * end. It has no bar or rule: the page fades out underneath. Below `lg` the
 * menu does not fit, so a compact bar carries the logo, search and the drawer.
 */
export function DocsHeader({ className, ...props }: ComponentProps<"header">) {
  const { slots } = useNotebookLayout();
  const scrolled = useScrolled();
  useFoldedFlag(scrolled);

  return (
    <header
      id="nd-subnav"
      {...props}
      className={cn(
        "pointer-events-none sticky top-(--fd-docs-row-1) z-30 h-14 [grid-area:header] layout:[--fd-header-height:--spacing(14)]",
        className,
      )}
    >
      <BlurMagic
        background="var(--docs-page-surface)"
        blur="6px"
        className="docs-header-veil"
        height="5.5rem"
        side="top"
        stop="60%"
        style={{
          background:
            "linear-gradient(to bottom, var(--docs-page-surface) 60%, transparent)",
        }}
      />

      <div className="max-lg:hidden">
        <FloatingSiteMenu
          className="w-[calc(100%-3rem)]! max-w-none!"
          end={
            <div className="flex items-center gap-1">
              {/* The menu needs the room between lg and xl. */}
              <div className="max-xl:hidden">
                <DocsSearchTrigger />
              </div>
              <div className="xl:hidden">
                <DocsSearchTrigger compact />
              </div>
              <ChangelogPopover />
            </div>
          }
          foldedEnd={
            <div className="flex items-center gap-0.5">
              <DocsSearchTrigger className="size-8 rounded-sm" compact />
              <ChangelogPopover />
            </div>
          }
          scrolled={scrolled}
        />
      </div>

      <div className="overlay-surface portfolio-float-surface pointer-events-auto absolute inset-x-4 top-2 flex items-center justify-between rounded-lg border border-border bg-popover py-0.5 pr-1 pl-3 text-popover-foreground lg:hidden">
        <a href="/">
          <Logo />
        </a>
        <div className="flex items-center">
          <DocsSearchTrigger compact />
          <ChangelogPopover />
          {slots.sidebar ? (
            <slots.sidebar.trigger
              className={cn(
                buttonVariants({
                  className: "p-2 text-muted-foreground md:hidden",
                  color: "ghost",
                  size: "icon-sm",
                }),
              )}
            >
              <Sidebar />
            </slots.sidebar.trigger>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/**
 * Tells the columns beside the menu that the corners are free, so the sidebar,
 * the table of contents and the stage tools move up (docs-columns.css). It is
 * only "false" after a first fold, which keeps the way back from animating on
 * load.
 */
function useFoldedFlag(folded: boolean) {
  useEffect(() => {
    const { dataset } = document.documentElement;
    if (folded || dataset.docsMenuFolded) {
      dataset.docsMenuFolded = String(folded);
    }
  }, [folded]);

  useEffect(
    () => () => {
      delete document.documentElement.dataset.docsMenuFolded;
    },
    [],
  );
}

const DocsSearchTrigger = ({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) => {
  const { enabled, hotKey, open, setOpenSearch } = useSearchContext();
  const button = useRef<HTMLButtonElement>(null);
  const openedHere = useRef(false);

  useEffect(() => {
    if (open || !openedHere.current) {
      return;
    }

    openedHere.current = false;
    const frame = requestAnimationFrame(() =>
      button.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open]);

  if (!enabled) {
    return null;
  }

  return (
    <button
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-label="Open Search"
      className={cn(
        "focus-ring state-transition flex cursor-pointer items-center gap-2 rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground",
        compact
          ? "size-10 justify-center"
          : "docs-layout-search docs-panel min-h-8 w-44 px-2 text-xs",
        className,
      )}
      data-search={compact ? "" : undefined}
      data-search-full={compact ? undefined : ""}
      onClick={() => {
        openedHere.current = true;
        setOpenSearch(true);
      }}
      ref={button}
      type="button"
    >
      <Search aria-hidden="true" className="size-4" />
      {compact ? null : (
        <>
          <span aria-hidden="true">Search</span>
          <span aria-hidden="true" className="ms-auto inline-flex gap-0.5">
            {hotKey.map(({ display, key }) => (
              <kbd
                className="rounded-sm bg-muted px-1 font-sans text-xs"
                key={typeof key === "string" ? key : "modifier"}
              >
                {display}
              </kbd>
            ))}
          </span>
        </>
      )}
    </button>
  );
};
