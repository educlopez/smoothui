"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";

export type SpectrumLinkProps = Omit<ComponentPropsWithRef<"a">, "children"> & {
  children: string;
  href: string;
  detail?: string;
};
export default function SpectrumLink({
  children,
  href,
  detail,
  className,
  onPointerEnter,
  onFocus,
  ...props
}: SpectrumLinkProps) {
  const reduced = useReducedMotion();
  function sweep(anchor: HTMLAnchorElement) {
    if (reduced) {
      return;
    }
    anchor
      .querySelectorAll<HTMLElement>("[data-glyph]")
      .forEach((glyph, index) => {
        const options = {
          delay: index * 12,
          duration: 190,
        };
        const hue = index * 11;
        const tint = (deg: number) =>
          `oklch(from var(--color-blue) calc(l + .13) c ${209 + deg})`;
        // WAAPI timing on the whole effect would hold the transparent first
        // frame for 190 ms. Step each interval, like CSS keyframes do.
        const stepped = (frames: Keyframe[]) =>
          frames.map((frame) => ({ ...frame, easing: "steps(1,end)" }));
        for (const node of [glyph, glyph.firstElementChild]) {
          for (const a of node?.getAnimations() ?? []) {
            a.cancel();
          }
        }
        glyph.animate(
          stepped([
            { color: "transparent" },
            { color: tint(hue), offset: 0.4 },
            { color: tint(hue + 60), offset: 0.7 },
            { color: tint(hue + 60) },
          ]),
          options,
        );
        glyph.firstElementChild?.animate(
          stepped([
            { opacity: 0 },
            {
              background: tint(hue),
              offset: 0.01,
              opacity: 1,
              transform: "none",
            },
            {
              background: tint(hue + 40),
              offset: 0.15,
              opacity: 1,
              transform: "translateX(28%) scaleX(.5)",
            },
            {
              background: tint(hue - 40),
              offset: 0.29,
              opacity: 1,
              transform: "translateX(-12%) scaleY(.3)",
            },
            { offset: 0.42, opacity: 0 },
            { opacity: 0 },
          ]),
          options,
        );
      });
  }
  function word(value: string) {
    return Array.from(
      new Intl.Segmenter().segment(value),
      ({ segment, index }) => (
        <span className="relative" data-glyph="" key={index}>
          <span className="absolute -inset-x-[.03em] top-[.22em] bottom-[.12em] opacity-0" />
          {segment}
        </span>
      ),
    );
  }
  return (
    <a
      {...props}
      href={href}
      className={cn(
        "focus-ring state-transition relative inline-flex items-baseline gap-2 rounded-lg px-2 py-1 text-foreground outline-none hover:bg-muted",
        className,
      )}
      onFocus={(e) => {
        onFocus?.(e);
        if (e.currentTarget.matches(":focus-visible")) {
          sweep(e.currentTarget);
        }
      }}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
          sweep(e.currentTarget);
        }
      }}
    >
      <span className="sr-only">
        {children} {detail}
      </span>
      <span aria-hidden="true">{word(children)}</span>
      {Boolean(detail) && (
        <span aria-hidden="true" className="text-muted-foreground">
          {word(detail ?? "")}
        </span>
      )}
    </a>
  );
}
