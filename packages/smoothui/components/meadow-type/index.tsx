"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import { mountMeadow } from "./renderer";

export type MeadowTypeProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  /** Text grown into the field. A short phrase works best. */
  text: string;
  /** Blade density, from 0.4 to 1.4. */
  density?: number;
  /** Enable the local pointer wake. */
  interactive?: boolean;
  /** Ambient wind strength from 0 (still) to 2. */
  wind?: number;
};

export default function MeadowType({
  text,
  density = 1,
  interactive = true,
  wind = 1,
  className,
  ...props
}: MeadowTypeProps) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!canvas.current) {
      return;
    }
    return mountMeadow({
      canvas: canvas.current,
      density: Number.isFinite(density)
        ? Math.min(1.4, Math.max(0.4, density))
        : 1,
      interactive,
      ready: setReady,
      reduced: Boolean(reduced),
      text,
      wind: Number.isFinite(wind) ? Math.min(2, Math.max(0, wind)) : 1,
    });
  }, [density, interactive, reduced, text, wind]);

  return (
    <div
      {...props}
      className={cn(
        "relative isolate aspect-[2.24] w-full overflow-hidden rounded-2xl",
        className,
      )}
    >
      <span
        className={cn(
          "sr-only",
          !ready &&
            "not-sr-only absolute inset-x-0 top-[39%] text-center font-bold text-3xl text-success-foreground",
        )}
      >
        {text}
      </span>
      {!ready && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[93%] rounded-b-2xl bg-linear-to-br from-success via-success/70 to-warning/75"
        />
      )}
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: canvas has no focus target or keyboard actions; the text is exposed separately */}
      <canvas
        aria-hidden="true"
        className="absolute inset-0 size-full touch-pan-y"
        ref={canvas}
      />
    </div>
  );
}
