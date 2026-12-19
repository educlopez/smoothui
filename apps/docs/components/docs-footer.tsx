import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

const FOOTER_DOCS = [
  { href: "/docs/guides/installation", label: "Installation" },
  { href: "/docs/components", label: "Components" },
  { href: "/docs/guides/changelog", label: "Changelog" },
];

const FOOTER_PROJECT = [
  { href: "https://github.com/educlopez/smoothui", label: "GitHub" },
  { href: "https://wingtics.com", label: "wingtics.com" },
];

const FOOTER_LINK =
  "focus-ring state-transition inline-flex min-h-8 items-center gap-1 rounded-sm py-1 text-muted-foreground text-sm outline-none hover:text-foreground hover:decoration-brand hover:underline hover:underline-offset-4 pointer-coarse:min-h-10 [html[data-custom-accent]_&]:hover:text-brand-ink";

export function DocsFooterContent() {
  return (
    <div className="not-prose grid gap-3 border-border border-t pt-4">
      <nav
        aria-label="Documentation footer"
        className="flex flex-wrap items-center gap-x-4 gap-y-0.5"
      >
        {FOOTER_DOCS.map(({ href, label }) => (
          <Link className={FOOTER_LINK} href={href} key={href}>
            {label}
          </Link>
        ))}
        {FOOTER_PROJECT.map(({ href, label }) => (
          <a
            className={FOOTER_LINK}
            href={href}
            key={href}
            rel="noopener noreferrer"
            target="_blank"
          >
            {label}
            <ArrowUpRight aria-hidden="true" className="size-3" />
          </a>
        ))}
      </nav>
      <p className="text-muted-foreground text-xs tabular-nums">
        &copy; {new Date().getFullYear()} SmoothUI
      </p>
    </div>
  );
}

export default function DocsFooter() {
  return (
    <footer className="px-4 pt-5 pb-24 md:ps-[calc(var(--fd-sidebar-width)+2rem)] md:pe-8">
      <div className="mx-auto w-full max-w-[56.25rem]">
        <DocsFooterContent />
      </div>
    </footer>
  );
}
