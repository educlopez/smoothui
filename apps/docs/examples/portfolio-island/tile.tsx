import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The square that holds a view's art, in the portfolio's language: the
 * raised overlay surface, the dotted paper of the widgets and a hairline.
 */
export function Tile({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-xs bg-[var(--overlay-raised)] text-foreground ring-1 ring-white/10",
        className
      )}
    >
      <span className="pointer-events-none absolute inset-0 bg-[length:6px_6px] bg-[radial-gradient(rgb(255_255_255/0.1)_0.75px,transparent_0.75px)]" />
      <span className="relative grid place-items-center">{children}</span>
    </span>
  );
}
