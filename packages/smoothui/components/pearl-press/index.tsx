"use client";
import { cn } from "@repo/smoothui-utils";
import type { ComponentPropsWithRef } from "react";
export type PearlPressProps = ComponentPropsWithRef<"button">;
export default function PearlPress({
  className,
  children,
  ...props
}: PearlPressProps) {
  return (
    <button
      {...props}
      type={props.type ?? "button"}
      className={cn(
        "group focus-ring relative cursor-pointer rounded-full p-px outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      <span className="relative isolate flex min-h-14 items-center justify-center overflow-hidden rounded-full bg-card px-8 py-4 font-medium text-foreground shadow-blue/15 shadow-lg motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-active:group-enabled:scale-x-107 motion-safe:group-active:group-enabled:scale-y-91">
        <span
          aria-hidden="true"
          className="absolute -inset-x-10 -inset-y-24 -z-10 bg-conic-150 from-blue via-brand to-info opacity-60 transition-transform duration-300 motion-safe:group-focus-visible:rotate-90 motion-safe:group-enabled:group-hover:rotate-90 motion-reduce:transition-none"
        />
        <span
          aria-hidden="true"
          className="absolute inset-[1.5px] -z-10 rounded-full bg-radial-[at_53%_50%] from-card via-card/90 to-card/30 shadow-inner"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-4 top-1 h-2 rounded-full bg-linear-to-r from-on-brand via-on-brand/10 to-transparent blur-[1px]"
        />
        {children}
      </span>
    </button>
  );
}
