"use client";

import { cn } from "@repo/smoothui-utils";
import type { ReactNode } from "react";

export interface ContentSkeletonProps {
  /** Content to wrap - skeleton will match its dimensions. */
  children?: ReactNode;
  /** Classes applied to the stable content wrapper. */
  className?: string;
  /** When true, hide and make the content inert without remounting it. */
  loading?: boolean;
}

export default function ContentSkeleton({
  loading = true,
  children,
  className,
}: ContentSkeletonProps) {
  return (
    <div aria-busy={loading} className={cn("relative rounded-md", className)}>
      {children === undefined ? null : (
        <div
          className={cn(
            "transition-opacity motion-reduce:transition-none",
            loading && "opacity-0",
          )}
          inert={loading}
        >
          {children}
        </div>
      )}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] bg-muted-foreground/15 transition-opacity motion-reduce:transition-none",
          loading ? "motion-safe:animate-pulse" : "opacity-0",
        )}
      />
    </div>
  );
}
