"use client";

import { useSidebar } from "fumadocs-ui/components/sidebar/base";
import { PanelLeft } from "lucide-react";

export interface DocsBreadcrumbProps {
  /** e.g. "Components". */
  section: string;
  /** e.g. "Siri Orb". */
  title: string;
}

/**
 * Breadcrumb that doubles as the sidebar handle.
 *
 * The sidebar is docked open on these pages, and this button toggles it through
 * Fumadocs' sidebar context, so it closes what it opened. When collapsed, the
 * sidebar still reveals as a floating card at the left edge of the viewport.
 */
export const DocsBreadcrumb = ({ section, title }: DocsBreadcrumbProps) => {
  const { collapsed, setCollapsed } = useSidebar();

  return (
    <nav
      aria-label="Breadcrumb"
      className="not-prose flex min-w-0 items-center gap-1.5 text-xs"
    >
      {/* Icon and section name are one control: the crumb *is* the handle, so
          there is nothing to aim at separately. */}
      <button
        className="focus-ring state-transition -ms-1.5 flex min-h-8 pointer-coarse:min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-muted-foreground outline-none hover:bg-muted hover:text-foreground"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}
        type="button"
      >
        <PanelLeft aria-hidden="true" size={15} />
        {section}
      </button>
      <span aria-hidden="true" className="text-muted-foreground/60">
        /
      </span>
      <span
        aria-current="page"
        className="truncate font-medium text-foreground"
        title={title}
      >
        {title}
      </span>
    </nav>
  );
};
