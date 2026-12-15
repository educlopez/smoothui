"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_CARTON,
  DEFAULT_ROWS,
  normalizeRows,
  type ParcelMark,
  type ParcelRows,
  SMOOTHUI_MARK,
} from "./parcel-config";
import type { mountParcels } from "./parcel-scene";
import { ParcelStill } from "./parcel-still";

export type {
  ParcelBox,
  ParcelMark,
  ParcelRows,
  ParcelSticker,
} from "./parcel-config";

export interface ParcelStackActions {
  /** Push the highest visible parcel. */
  nudge: () => void;
  /** Rebuild the stack in its original layout. */
  reset: () => void;
}

export type ParcelStackProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  /** CSS color for the cardboard, e.g. a hex value. Defaults to natural kraft. */
  cartonColor?: string;
  /** Replaces the default keyboard-accessible controls. Called only in the live scene. */
  controls?: (actions: ParcelStackActions) => ReactNode;
  /** Accessible name of the scene and its static fallback. */
  label?: string;
  /** A custom animated SVG mark, or false to hide all mascot prints. */
  mark?: ParcelMark | false;
  /** Centered rows from bottom to top. Up to six rows of six boxes. */
  rows?: ParcelRows;
};

const CONTROL =
  "focus-ring state-transition min-h-10 rounded-md border border-border bg-card px-3 text-foreground text-sm outline-none hover:bg-muted";

export default function ParcelStack({
  cartonColor = DEFAULT_CARTON,
  className,
  controls,
  label = "Stack of cardboard parcels",
  mark = SMOOTHUI_MARK,
  rows = DEFAULT_ROWS,
  ...props
}: ParcelStackProps) {
  const stage = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const layout = useMemo(() => normalizeRows(rows), [rows]);
  const runtime = useRef<ReturnType<typeof mountParcels>>(null);
  const [ready, setReady] = useState(false);
  const actions: ParcelStackActions = {
    nudge: () => runtime.current?.nudge(),
    reset: () => runtime.current?.reset(),
  };

  useEffect(() => {
    if (reduced || !layout.length) {
      setReady(false);
      return;
    }
    let disposed = false;
    const start = async () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      const { loadParcels, mountParcels: mount } = await import(
        "./parcel-scene"
      );
      await loadParcels();
      if (disposed || !(stage.current && target.current)) {
        return;
      }
      const unavailable = () => {
        runtime.current?.destroy();
        runtime.current = null;
        setReady(false);
      };
      runtime.current = mount(
        stage.current,
        target.current,
        { cartonColor, mark, rows: layout },
        unavailable
      );
      setReady(true);
    };
    start().catch(() => {
      if (!disposed) {
        setReady(false);
      }
    });
    return () => {
      disposed = true;
      runtime.current?.destroy();
      runtime.current = null;
    };
  }, [cartonColor, layout, mark, reduced]);

  const live = ready && !reduced && layout.length > 0;
  return (
    <div
      {...props}
      className={cn("relative isolate h-96 w-full", className)}
      data-parcel-stack={live ? "physics" : "static"}
    >
      <div className="absolute inset-0 overflow-hidden" ref={stage}>
        {!live && (
          <ParcelStill
            carton={cartonColor}
            label={label}
            mark={mark}
            rows={layout}
          />
        )}
        <canvas
          aria-label={label}
          className="absolute inset-0 size-full cursor-default touch-none"
          hidden={!live}
          ref={target}
          role="img"
        />
      </div>
      {!!live &&
        (controls ? (
          controls(actions)
        ) : (
          <div className="absolute right-3 bottom-3 flex flex-wrap justify-end gap-2">
            <button className={CONTROL} onClick={actions.nudge} type="button">
              Nudge parcel
            </button>
            <button className={CONTROL} onClick={actions.reset} type="button">
              Rebuild stack
            </button>
          </div>
        ))}
    </div>
  );
}
