import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function DocsCatalogueTile({
  children,
  href,
  label,
  title,
}: {
  children: ReactNode;
  href: string;
  label?: string;
  title: string;
}) {
  return (
    <article className="docs-panel docs-catalogue-card relative flex h-full flex-col overflow-hidden">
      <div className="docs-media-inset overflow-hidden rounded-t-[inherit] bg-muted">
        {children}
      </div>
      <p className="mt-auto flex h-11 items-center justify-between gap-2 px-4 font-medium text-foreground text-sm">
        <span className="truncate">{title}</span>
        <ArrowUpRight
          aria-hidden="true"
          className="docs-card-arrow size-3.5 shrink-0 text-muted-foreground"
        />
      </p>
      <Link
        aria-label={label ?? title}
        className="focus-ring absolute inset-0 z-10 rounded-[inherit] outline-none focus-visible:ring-inset"
        href={href}
      />
    </article>
  );
}
