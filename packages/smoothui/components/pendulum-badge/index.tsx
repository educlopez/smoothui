"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export interface PendulumBadgeProps {
  className?: string;
  detail?: string;
  firstName: string;
  lastName: string;
  serial?: string;
}

export default function PendulumBadge({
  className,
  firstName,
  lastName,
  detail = "Studio pass",
  serial = "Studio 01",
}: PendulumBadgeProps) {
  const reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    if (reduced) {
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const start = async () => {
      const [{ mountBadge }, { loadPhysics }] = await Promise.all([
        import("./scene"),
        import("./rig"),
      ]);
      await loadPhysics();
      if (cancelled || !(stage.current && canvas.current && control.current)) {
        return;
      }
      dispose = mountBadge(
        stage.current,
        canvas.current,
        control.current,
        { detail, firstName, lastName, serial },
        () => {
          dispose?.();
          dispose = undefined;
          setReady(false);
        },
      );
      setReady(true);
    };
    start().catch(() => {
      if (!cancelled) {
        setReady(false);
      }
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [detail, firstName, lastName, reduced, serial]);
  return (
    <div
      className={cn(
        "group relative h-[clamp(23rem,54vh,35rem)] w-full overflow-hidden",
        className,
      )}
      data-pendulum-stage=""
      data-renderer={ready && !reduced ? "rapier-webgl" : "static"}
      ref={stage}
    >
      <div
        aria-hidden={ready && !reduced}
        aria-label={`${firstName} ${lastName}, ${detail}, ${serial}`}
        className="absolute inset-0 flex flex-col items-center group-data-[renderer=rapier-webgl]:hidden"
        role="img"
      >
        <span className="h-[34%] w-3 bg-foreground/90 ring-1 ring-border ring-inset" />
        <span className="-mt-2 h-5 w-3 rounded-full border-2 border-muted-foreground" />
        <span className="-mt-1 flex aspect-[.7] w-[25%] max-w-36 flex-col rounded-md border border-border bg-card p-3 text-foreground shadow-md">
          <span className="text-muted-foreground text-xs">{serial}</span>
          <span className="my-auto font-serif text-lg italic leading-tight sm:text-2xl">
            {firstName}
            <br />
            <span className="text-brand-ink">{lastName}</span>
          </span>
          <span className="border-border border-t pt-1 text-[10px] uppercase">
            {detail}
          </span>
        </span>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        hidden={!ready || Boolean(reduced)}
      >
        <canvas className="block size-full" ref={canvas} />
      </div>
      <button
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
        aria-label={`Swing ${firstName} ${lastName}'s badge`}
        className="focus-ring absolute top-0 left-0 cursor-grab touch-none rounded-lg outline-none active:cursor-grabbing"
        data-pendulum-card=""
        hidden={!ready || Boolean(reduced)}
        ref={control}
        type="button"
      />
    </div>
  );
}
