"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useId, useState } from "react";
export type LensLineProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  children: string;
};
export default function LensLine({
  children,
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: LensLineProps) {
  const reduced = useReducedMotion(),
    id = useId(),
    [y, set] = useState(139);
  const url = (suffix: string) => `url(#${id}${suffix})`;
  return (
    <span
      {...props}
      className={cn(
        "relative block aspect-[2] w-full max-w-2xl overflow-hidden rounded-2xl bg-on-brand text-on-brand",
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
        set(70 + (160 * (e.clientY - b.top)) / b.height);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        set(139);
      }}
    >
      <span className="absolute inset-0 bg-on-brand brightness-[.035]" />
      <span className="sr-only">{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 300"
        className="relative size-full"
      >
        <defs>
          <text
            id={id}
            x="300"
            y="209"
            textAnchor="middle"
            fontFamily="Arial Black, Arial, sans-serif"
            fontSize="166"
            fontWeight="1000"
            textLength="545"
            lengthAdjust="spacingAndGlyphs"
            letterSpacing="-5"
          >
            {children}
          </text>
          <linearGradient id={`${id}glass`} x2="0" y2="1">
            {[0.22, 0.11, 0.21, 0.33, 0.32, 0.38, 0.72].map((opacity, i) => (
              <stop
                key={opacity}
                offset={i / 6}
                stopColor="currentColor"
                stopOpacity={opacity}
              />
            ))}
          </linearGradient>
          <linearGradient
            id={`${id}beam`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={y - 44}
            y2={y + 44}
          >
            <stop stopColor="var(--color-brand-light)" stopOpacity="0" />
            <stop
              offset=".39"
              stopColor="var(--color-brand)"
              stopOpacity=".28"
            />
            <stop offset=".52" stopColor="currentColor" stopOpacity=".98" />
            <stop
              offset=".64"
              stopColor="var(--color-warning)"
              stopOpacity=".29"
            />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <filter id={`${id}edge`} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="soft" />
            <feSpecularLighting
              in="soft"
              result="shine"
              surfaceScale="8"
              specularConstant="1.45"
              specularExponent="12"
            >
              <fePointLight x="245" y={y} z="210" />
            </feSpecularLighting>
            <feComposite
              in="shine"
              in2="SourceAlpha"
              operator="in"
              result="lit"
            />
            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="lit" />
            </feMerge>
          </filter>
          <filter
            id={`${id}bloom`}
            x="-15%"
            y="-30%"
            width="130%"
            height="160%"
          >
            <feGaussianBlur stdDeviation="8 3" />
          </filter>
          <clipPath id={`${id}clip`}>
            <use href={`#${id}`} />
          </clipPath>
        </defs>
        <use
          href={`#${id}`}
          fill={url("glass")}
          filter={url("edge")}
          stroke="currentColor"
          strokeOpacity=".47"
          strokeWidth="1.7"
        />
        <g clipPath={url("clip")}>
          <use
            href={`#${id}`}
            fill="none"
            stroke={url("beam")}
            strokeWidth="15"
            filter={url("bloom")}
          />
          <rect width="600" height="300" fill={url("beam")} opacity=".065" />
        </g>
      </svg>
    </span>
  );
}
