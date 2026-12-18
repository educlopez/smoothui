"use client";

import { useDocsSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from "fumadocs-ui/components/dialog/search";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import type { SharedProps } from "fumadocs-ui/contexts/search";
import { useRef } from "react";

export function DocsSearchDialog({ onOpenChange, open }: SharedProps) {
  const { locale } = useI18n();
  const { query, search, setSearch } = useDocsSearch({ locale, type: "fetch" });
  const restoreFocus = useRef<HTMLElement | null>(null);

  return (
    <SearchDialog
      isLoading={query.isLoading}
      onOpenChange={onOpenChange}
      onSearchChange={setSearch}
      open={open}
      search={search}
    >
      <SearchDialogOverlay className="backdrop-blur-none motion-reduce:animate-none" />
      <SearchDialogContent
        className="docs-float-panel docs-float-search overlay-surface portfolio-float-surface max-w-xl rounded-lg border-border p-[var(--portfolio-float-padding)] motion-reduce:animate-none md:top-[min(16dvh,8rem)]"
        onCloseAutoFocus={(event) => {
          if (restoreFocus.current?.isConnected) {
            event.preventDefault();
            restoreFocus.current.focus();
          }
        }}
        onOpenAutoFocus={() => {
          restoreFocus.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
        }}
      >
        <SearchDialogHeader className="gap-2.5 px-2.5 py-1.5">
          <SearchDialogIcon aria-hidden="true" />
          <SearchDialogInput aria-label="Search documentation" />
          <SearchDialogClose
            aria-label="Close search"
            className="focus-ring h-8 rounded-sm border-border bg-background px-2 text-xs outline-none hover:bg-[var(--portfolio-float-selected)]"
          />
        </SearchDialogHeader>
        <SearchDialogList items={query.data === "empty" ? null : query.data} />
      </SearchDialogContent>
    </SearchDialog>
  );
}
