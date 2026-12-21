"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { useId, useState } from "react";
export type CrystalLetteringProps = Omit<
  ComponentPropsWithRef<"span">,
  "children"
> & {
  children: string;
};
export default function CrystalLettering({
  children,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: CrystalLetteringProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const [shift, set] = useState(0.36);
  return (
    <span
      {...props}
      className={cn(
        "relative block aspect-[2] w-full max-w-2xl overflow-hidden rounded-2xl bg-linear-to-br from-blue via-info to-brand text-on-brand",
        className,
      )}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (
          reduced ||
          !(e.buttons || matchMedia("(hover:hover) and (pointer:fine)").matches)
        ) {
          return;
        }
        const b = e.currentTarget.getBoundingClientRect();
        set(((e.clientX - b.left) / b.width) * 2 - 1);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        set(0.36);
      }}
    >
      <span className="sr-only">{children}</span>
      <svg viewBox="0 0 600 300" aria-hidden="true" className="size-full">
        <defs>
          <linearGradient
            id={`${id}g`}
            gradientTransform={`rotate(${60 + shift * 32} .5 .5)`}
          >
            <stop stopColor="currentColor" />
            <stop offset=".27" stopColor="currentColor" stopOpacity=".26" />
            <stop offset=".48" stopColor="var(--color-blue)" stopOpacity=".3" />
            <stop offset=".52" stopColor="currentColor" stopOpacity=".87" />
            <stop offset=".7" stopColor="currentColor" stopOpacity=".22" />
            <stop offset="1" stopColor="currentColor" />
          </linearGradient>
          <filter id={id} x="-4%" y="-10%" width="108%" height="120%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="soft" />
            <feSpecularLighting
              in="soft"
              surfaceScale="6"
              specularConstant="1.25"
              specularExponent="18"
              result="edge"
            >
              <fePointLight x={300 + shift * 320} y="-30" z="200" />
            </feSpecularLighting>
            <feComposite
              in="edge"
              in2="SourceAlpha"
              operator="in"
              result="shine"
            />
            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="shine" />
            </feMerge>
          </filter>
        </defs>
        <g
          filter={`url(#${id})`}
          fill={`url(#${id}g)`}
          stroke="currentColor"
          strokeOpacity=".7"
          strokeWidth="1.5"
        >
          <text
            x="300"
            y="185"
            textAnchor="middle"
            textLength="455"
            lengthAdjust="spacingAndGlyphs"
            fontSize="134"
            fontWeight="800"
            letterSpacing="-8"
          >
            {children}
          </text>
        </g>
      </svg>
    </span>
  );
}
