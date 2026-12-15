"use client";

import ExpandableNavbar from "@repo/smoothui/components/expandable-navbar";
import {
  ArrowUpRight,
  BookOpen,
  Grid2X2,
  Layers,
  ListChecks,
  SwatchBook,
} from "lucide-react";

const LINKS = [
  {
    href: "/docs/components",
    icon: Grid2X2,
    label: "Components",
    text: "Interactive React components",
  },
  {
    href: "/docs/blocks",
    icon: Layers,
    label: "Blocks",
    text: "Page sections ready to compose",
  },
  {
    href: "/docs/templates",
    icon: SwatchBook,
    label: "Templates",
    text: "Complete starter layouts",
  },
  {
    href: "/docs/guides",
    icon: BookOpen,
    label: "Guides",
    text: "Install and customize SmoothUI",
  },
  {
    href: "/docs/guides/changelog",
    icon: ListChecks,
    label: "Changelog",
    text: "Recent updates to the catalogue",
  },
];

function NavLinks({ from, to }: { from: number; to: number }) {
  return (
    <ul className="grid gap-0.5">
      {LINKS.slice(from, to).map(({ href, icon: Icon, label, text }) => (
        <li key={href}>
          <a
            className="focus-ring state-transition group flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none hover:bg-primary"
            href={href}
            rel="noopener"
            target="_blank"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-card">
              <Icon aria-hidden="true" className="size-4 text-brand-ink" />
            </span>
            <span className="grid min-w-0 flex-1">
              <span className="font-medium text-sm">{label}</span>
              <span className="text-muted-foreground text-xs">{text}</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}

const items = [
  { id: "product", label: "Product", panel: <NavLinks from={0} to={3} /> },
  { id: "resources", label: "Resources", panel: <NavLinks from={3} to={5} /> },
];

export default function ExpandableNavbarDemo() {
  return (
    <div className="flex min-h-72 w-full justify-center px-1 pt-6">
      <div className="w-full max-w-sm">
        <ExpandableNavbar items={items} width="100%" />
      </div>
    </div>
  );
}
