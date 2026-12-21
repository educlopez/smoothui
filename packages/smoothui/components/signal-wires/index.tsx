"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ReactNode, useRef, useState } from "react";
import { SignalPipe } from "./signal-pipe";

interface Point {
  x: number;
  y: number;
}

interface SignalNode extends Point {
  active?: boolean;
  detail?: ReactNode;
  /** How strongly the received signal illuminates the inside of the card. */
  energy?: number;
  icon?: ReactNode;
  id: string;
  label: string;
  /** Position of the light front as it crosses the panel, from left to right. */
  wave?: number;
}

interface SignalEdge {
  active?: boolean;
  /** Connection state when controlled. Omit for an initially connected cable. */
  connected?: boolean;
  from: string;
  /** Progress of one light pulse through a connected cable, from zero to one. */
  pulse?: number;
  to: string;
}

export interface SignalWiresProps {
  allowDisconnect?: boolean;
  allowNodeDrag?: boolean;
  className?: string;
  edges: readonly SignalEdge[];
  label?: string;
  nodes: readonly SignalNode[];
  onConnectionChange?: (from: string, to: string, connected: boolean) => void;
  onNodeMove?: (id: string, position: Point) => void;
}

const WIDTH = 360;
const HEIGHT = 238;
const HALF_CARD = 44;
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const position = ({ x, y }: Point) => ({
  left: `${(x / WIDTH) * 100}%`,
  top: `${(y / HEIGHT) * 100}%`,
});

function cablePath(start: Point, tip: Point, direction: number) {
  const reach = clamp(Math.abs(tip.x - start.x) * 0.65, 12, 73);
  return `M${start.x} ${start.y} C${start.x + reach * direction} ${start.y}, ${tip.x - reach * direction} ${tip.y}, ${tip.x} ${tip.y}`;
}

export default function SignalWires({
  allowDisconnect = false,
  allowNodeDrag = true,
  nodes,
  edges,
  className,
  label = "Workflow",
  onConnectionChange,
  onNodeMove,
}: SignalWiresProps) {
  const panel = useRef<HTMLElement>(null);
  const [offsets, setOffsets] = useState<Record<string, Point>>({});
  const [links, setLinks] = useState<Record<string, boolean>>({});
  const [drawing, setDrawing] = useState<{ key: string; tip: Point }>();
  const plug = useRef<{
    id: number;
    key: string;
    moved: boolean;
    start: Point;
  }>(null);
  const moving = useRef<{
    id: number;
    node: string;
    origin: Point;
    start: Point;
  }>(null);
  const reduced = useReducedMotion();

  const point = (node: SignalNode) => offsets[node.id] ?? node;
  const place = (id: string, x: number, y: number) => {
    const next = {
      x: clamp(x, HALF_CARD + 7, WIDTH - HALF_CARD - 7),
      y: clamp(y, 30, HEIGHT - 30),
    };
    setOffsets((previous) => ({ ...previous, [id]: next }));
    onNodeMove?.(id, next);
  };

  const locate = (clientX: number, clientY: number) => {
    const box = panel.current?.getBoundingClientRect();
    if (!(box?.width && box.height)) {
      return;
    }
    return {
      x: clamp(((clientX - box.left) * WIDTH) / box.width, 2, WIDTH - 2),
      y: clamp(((clientY - box.top) * HEIGHT) / box.height, 2, HEIGHT - 2),
    };
  };
  const distance = (a: Point, b: Point) => {
    const box = panel.current?.getBoundingClientRect();
    return box
      ? Math.hypot(
          ((a.x - b.x) * box.width) / WIDTH,
          ((a.y - b.y) * box.height) / HEIGHT,
        )
      : Number.POSITIVE_INFINITY;
  };
  const routes = edges.flatMap((edge) => {
    const source = nodes.find((node) => node.id === edge.from);
    const destination = nodes.find((node) => node.id === edge.to);
    if (!(source && destination)) {
      return [];
    }
    const a = point(source);
    const b = point(destination);
    const direction = b.x >= a.x ? 1 : -1;
    const start = { x: a.x + HALF_CARD * direction, y: a.y };
    const target = { x: b.x - HALF_CARD * direction, y: b.y };
    const key = `${edge.from}:${edge.to}`;
    const connected = edge.connected ?? links[key] ?? true;
    const free = drawing?.key === key ? drawing.tip : undefined;
    const tip = free ?? target;
    return [
      {
        ...edge,
        connected,
        free,
        key,
        name: destination.label,
        path: cablePath(start, tip, direction),
        snapped: Boolean(free && distance(free, target) < 22),
        sourceName: source.label,
        start,
        target,
        tip,
      },
    ];
  });

  return (
    <section
      aria-label={label}
      className={cn(
        "relative isolate aspect-[360/238] w-full overflow-clip [--wire-core:color-mix(in_oklch,var(--color-foreground)_76%,var(--color-info)_24%)] [--wire-pipe:color-mix(in_oklch,var(--color-info)_65%,var(--color-brand)_35%)]",
        className,
      )}
      ref={panel}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
        preserveAspectRatio="none"
        viewBox="0 0 360 238"
      >
        {routes.map(({ key, connected, free, path, active, pulse }) =>
          connected || free ? (
            <g key={key}>
              <SignalPipe
                circuit={key}
                d={path}
                pulse={connected && !free && !reduced ? pulse : undefined}
              />
              {connected &&
              !free &&
              !reduced &&
              active &&
              pulse === undefined ? (
                <path
                  className="fill-none stroke-brand"
                  d={path}
                  pathLength={100}
                  strokeDasharray="9 110"
                  strokeLinecap="round"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    dur="1s"
                    from="9"
                    repeatCount="indefinite"
                    to="-110"
                  />
                </path>
              ) : null}
            </g>
          ) : null,
        )}
      </svg>
      {routes.map((route) => {
        const {
          key,
          sourceName,
          name,
          from,
          to,
          start,
          target,
          tip,
          connected,
          free,
          snapped,
        } = route;
        const commit = (next: boolean) => {
          setLinks((previous) => ({ ...previous, [key]: next }));
          if (next !== connected) {
            onConnectionChange?.(from, to, next);
          }
        };
        return (
          <div className="contents" key={key}>
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-info bg-card",
                connected &&
                  "bg-[var(--wire-core)] shadow-[0_0_8px_var(--wire-pipe)]",
              )}
              style={position(start)}
            />
            <span
              aria-hidden="true"
              data-signal-inlet={to}
              className={cn(
                "pointer-events-none absolute z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-info bg-card",
                connected &&
                  !free &&
                  "bg-[var(--wire-core)] shadow-[0_0_8px_var(--wire-pipe)]",
                snapped && "ring-[5px] ring-brand/35",
              )}
              style={position(target)}
            />
            {allowDisconnect ? (
              <button
                aria-label={
                  connected
                    ? `Disconnect ${sourceName} from ${name}`
                    : `Connect ${sourceName} to ${name}`
                }
                aria-pressed={connected}
                className="focus-ring absolute z-20 grid size-10 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-full outline-none active:cursor-grabbing"
                data-signal-plug={key}
                onClick={(event) => {
                  if (event.detail === 0) {
                    commit(!connected);
                  }
                }}
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0 || plug.current) {
                    return;
                  }
                  plug.current = {
                    id: event.pointerId,
                    key,
                    moved: false,
                    start: connected ? target : start,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const state = plug.current;
                  if (state?.key !== key || state.id !== event.pointerId) {
                    return;
                  }
                  const next = locate(event.clientX, event.clientY);
                  if (
                    next &&
                    (state.moved || distance(next, state.start) > 5)
                  ) {
                    state.moved = true;
                    setDrawing({
                      key,
                      tip: distance(next, target) < 12 ? target : next,
                    });
                  }
                }}
                onPointerUp={(event) => {
                  const state = plug.current;
                  if (state?.key !== key || state.id !== event.pointerId) {
                    return;
                  }
                  const next = locate(event.clientX, event.clientY);
                  plug.current = null;
                  setDrawing(undefined);
                  if (state.moved && next) {
                    commit(distance(next, target) <= 22);
                  }
                }}
                onLostPointerCapture={() => {
                  if (plug.current?.key === key) {
                    plug.current = null;
                    setDrawing(undefined);
                  }
                }}
                style={position(free ? tip : (connected && target) || start)}
                type="button"
              >
                <span
                  className={cn(
                    "size-2 rounded-full border border-info bg-card",
                    (connected || free) &&
                      "border-brand/70 bg-on-brand shadow-[0_0_10px_var(--color-brand)]",
                  )}
                />
              </button>
            ) : null}
          </div>
        );
      })}
      {nodes.map((node) => {
        const p = point(node);
        const energy = clamp(node.energy ?? Number(Boolean(node.active)), 0, 1);
        const detail = (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit]"
              style={{
                backgroundImage: `radial-gradient(ellipse at ${(node.wave ?? 0.5) * 100}% 54%, var(--color-brand), var(--color-info) 28%, transparent 74%)`,
                opacity: energy * 0.27,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:content-box,border-box] [mask-composite:exclude] [mask-image:linear-gradient(black,black),linear-gradient(black,black)]"
              style={{
                backgroundImage: `conic-gradient(from ${(node.wave ?? 0.5) * 300 - 140}deg, transparent, var(--color-brand) 24%, var(--wire-core) 33%, var(--wire-pipe) 62%, transparent 86%)`,
                opacity: energy,
              }}
            />
            <span className="relative flex min-w-0 items-center gap-0.5 border-border border-b pb-1.5 font-semibold text-[0.63rem] sm:gap-1 sm:text-xs">
              <span
                aria-hidden="true"
                className="grid size-3.5 shrink-0 place-items-center text-muted-foreground sm:size-4"
              >
                {node.icon}
              </span>
              <span className="truncate">{node.label}</span>
            </span>
            <span className="relative block min-w-0">{node.detail}</span>
          </>
        );
        const card =
          "absolute grid min-h-11 w-[24.44%] -translate-x-1/2 -translate-y-1/2 select-none gap-2 rounded-xl border border-border bg-card p-1.5 text-left text-foreground text-xs shadow-sm sm:p-2.5";
        if (!allowNodeDrag) {
          return (
            <div
              className={card}
              data-energy={energy}
              data-signal-node={node.id}
              key={node.id}
              style={position(p)}
            >
              {detail}
            </div>
          );
        }
        return (
          <button
            aria-label={`${node.label}, move with arrow keys`}
            className={cn(
              card,
              "focus-ring cursor-grab touch-none outline-none active:cursor-grabbing",
            )}
            data-energy={energy}
            data-signal-node={node.id}
            key={node.id}
            onKeyDown={(event) => {
              const step = event.shiftKey ? 3 : 9;
              const delta = {
                ArrowDown: [0, step],
                ArrowLeft: [-step, 0],
                ArrowRight: [step, 0],
                ArrowUp: [0, -step],
              }[event.key];
              if (delta) {
                event.preventDefault();
                place(node.id, p.x + delta[0], p.y + delta[1]);
              }
            }}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) {
                return;
              }
              const start = locate(event.clientX, event.clientY);
              if (start) {
                moving.current = {
                  id: event.pointerId,
                  node: node.id,
                  origin: p,
                  start,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }
            }}
            onPointerMove={(event) => {
              const state = moving.current;
              if (state?.id === event.pointerId && state.node === node.id) {
                const next = locate(event.clientX, event.clientY);
                if (next) {
                  place(
                    node.id,
                    state.origin.x + next.x - state.start.x,
                    state.origin.y + next.y - state.start.y,
                  );
                }
              }
            }}
            onLostPointerCapture={() => {
              moving.current = null;
            }}
            style={position(p)}
            type="button"
          >
            {detail}
          </button>
        );
      })}
    </section>
  );
}
