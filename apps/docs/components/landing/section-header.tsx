"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import type { ReactNode } from "react";

export interface SectionHeaderProps {
  align?: "center" | "left";
  className?: string;
  description?: ReactNode;
  id?: string;
  title: ReactNode;
}

export function SectionHeader({
  title,
  description,
  className,
  id,
  align = "center",
}: SectionHeaderProps) {
  const isCenter = align === "center";

  return (
    <div
      className={cn("max-w-3xl", isCenter && "mx-auto text-center", className)}
    >
      <h2
        className={cn(
          "text-balance font-allo-display font-medium text-3xl text-foreground leading-[1.08] tracking-[-0.035em] sm:text-[2.5rem] lg:text-[2.75rem]",
          isCenter && "text-center",
        )}
        id={id}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-3 max-w-[53ch] text-pretty text-base text-muted-foreground leading-relaxed",
            isCenter && "mx-auto text-center",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
