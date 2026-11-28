"use client";

import { cn } from "@repo/shadcn-ui/lib/utils";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function FloatCopyAction({
  label,
  value,
  className,
  variant = "default",
}: {
  label: string;
  value: string;
  className?: string;
  variant?: "default" | "ghost-icon";
}) {
  const [feedback, setFeedback] = useState<"copied" | "error" | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeout.current !== null) {
        clearTimeout(timeout.current);
      }
    },
    []
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("copied");
    } catch {
      setFeedback("error");
    }
    if (timeout.current !== null) {
      clearTimeout(timeout.current);
    }
    timeout.current = setTimeout(() => setFeedback(null), 1800);
  };

  const result = feedback === "copied" ? "Copied" : "Couldn’t copy. Try again.";

  const text = feedback ? result : label;

  return (
    <button
      aria-label={label}
      className={cn(
        "focus-ring state-transition flex cursor-pointer items-center justify-center rounded-md outline-none",
        variant === "ghost-icon"
          ? "pointer-coarse:size-10 size-8 shrink-0 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
          : "min-h-10 gap-2 bg-muted px-3 text-sm hover:bg-[var(--portfolio-float-selected,var(--accent))]",
        className
      )}
      onClick={copy}
      title={variant === "ghost-icon" ? label : undefined}
      type="button"
    >
      <span aria-hidden="true" className="docs-icon-swap size-4">
        <Copy
          className="size-4"
          data-hidden={feedback === "copied" ? "" : undefined}
        />
        <Check
          className="size-4"
          data-hidden={feedback === "copied" ? undefined : ""}
        />
      </span>
      {variant === "default" ? <span aria-hidden="true">{text}</span> : null}
      <span aria-live="polite" className="sr-only">
        {feedback ? result : ""}
      </span>
    </button>
  );
}
