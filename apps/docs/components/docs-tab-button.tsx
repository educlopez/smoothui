"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { DURATION_INSTANT, SPRING_SNAPPY } from "@repo/smoothui/lib/animation";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";

interface DocsTabButtonProps extends ComponentPropsWithRef<"button"> {
  selected: boolean;
  selectionId: string;
}

export function DocsTabButton({
  children,
  className,
  selected,
  selectionId,
  ...props
}: DocsTabButtonProps) {
  const reduceMotion = useReducedMotion();

  return (
    <button
      className={cn(
        "docs-inset-control install-tab install-cli-tab state-transition relative isolate text-muted-foreground hover:text-foreground",
        selected && "text-foreground",
        className
      )}
      type="button"
      {...props}
    >
      {selected ? (
        <motion.span
          aria-hidden="true"
          className="docs-inset-control pointer-events-none absolute inset-0 -z-10 border border-border bg-card"
          data-install-selection=""
          layoutId={selectionId}
          transition={reduceMotion ? DURATION_INSTANT : SPRING_SNAPPY}
        />
      ) : null}
      {children}
    </button>
  );
}
