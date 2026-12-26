"use client";

import SmoothButton, {
  type SmoothButtonProps,
} from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import type { ReactNode } from "react";

export type ClipCornersButtonProps = Omit<
  SmoothButtonProps,
  "asChild" | "children" | "shape" | "size" | "variant"
> & {
  children: ReactNode;
};

const CUT =
  "polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)";

const corners = [
  {
    id: "tl",
    position: "top-2 left-2",
    shift:
      "group-hover:translate-x-1 group-hover:translate-y-1 group-focus-visible:translate-x-1 group-focus-visible:translate-y-1",
    turn: "",
  },
  {
    id: "tr",
    position: "top-2 right-2",
    shift:
      "group-hover:-translate-x-1 group-hover:translate-y-1 group-focus-visible:-translate-x-1 group-focus-visible:translate-y-1",
    turn: "rotate-90",
  },
  {
    id: "br",
    position: "right-2 bottom-2",
    shift:
      "group-hover:-translate-x-1 group-hover:-translate-y-1 group-focus-visible:-translate-x-1 group-focus-visible:-translate-y-1",
    turn: "rotate-180",
  },
  {
    id: "bl",
    position: "bottom-2 left-2",
    shift:
      "group-hover:translate-x-1 group-hover:-translate-y-1 group-focus-visible:translate-x-1 group-focus-visible:-translate-y-1",
    turn: "-rotate-90",
  },
] as const;

export function ClipCornersButton({
  children,
  className,
  disabled,
  loading,
  style,
  type = "button",
  ...props
}: ClipCornersButtonProps) {
  return (
    <SmoothButton
      {...props}
      disabled={disabled}
      loading={loading}
      style={disabled || loading ? { clipPath: CUT, ...style } : style}
      className={cn(
        "focus-ring group isolate border-none bg-transparent px-8 font-medium font-mono text-background text-sm hover:bg-transparent disabled:bg-muted-foreground disabled:text-background disabled:ring-0",
        className,
      )}
      type={type}
      variant="ghost"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-foreground group-disabled:bg-muted-foreground"
        style={{ clipPath: CUT }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-px -z-10 bg-linear-to-b from-background/18 to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:opacity-100 motion-reduce:transition-none"
        style={{ clipPath: CUT }}
      />
      {corners.map(({ id, position, shift, turn }) => (
        <span
          aria-hidden="true"
          className={cn(
            "motion-reduce:translate-none pointer-events-none absolute size-1.5 opacity-50 transition-[translate,color,opacity] group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:text-brand group-aria-pressed:opacity-100 motion-reduce:transition-none",
            position,
            shift,
          )}
          data-corner={id}
          key={id}
        >
          <span
            className={cn(
              "block size-full border-current border-t border-l",
              turn,
            )}
          />
        </span>
      ))}
      <span className="inline-flex items-center gap-2 text-background">
        {children}
      </span>
    </SmoothButton>
  );
}

export default ClipCornersButton;
