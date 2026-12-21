"use client";

import { cn } from "@repo/smoothui-utils";
import { Armchair, Box } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { type Pair, rowLabel } from "./auditorium";
import { Cinema } from "./cinema";

export interface SeatSightlineProps {
  className?: string;
  currency?: string;
  defaultPair?: Pair;
  locale?: string;
  /** Eight rows of twelve seats. True denotes an occupied seat. */
  occupied?: readonly (readonly boolean[])[];
  /** Provide the booking action; no reservation is made without it. */
  onBook?: (pair: Pair) => void;
  /** Called after a pair is committed, not while dragging over candidates. */
  onPairChange?: (pair: Pair) => void;
  price?: number;
  subtitle?: string;
  title: string;
}

const rowIds = Array.from({ length: 8 }, (_, i) => i);
const columnIds = Array.from({ length: 12 }, (_, i) => i);
const firstPair = { column: 8, row: 6 };
const same = (a: Pair | null, b: Pair) =>
  a?.row === b.row && a.column === b.column;
const range = (pair: Pair) => `${pair.column + 1}–${pair.column + 2}`;
const clampLook = (value: number) => Math.min(1, Math.max(-1, value));
const seatKey = (row: number, column: number) => row * 12 + column;

interface Ghost {
  origin: Pair;
  target: Pair | null;
  x: number;
  y: number;
}
interface MapDrag {
  dx: number;
  dy: number;
  id: number;
  origin: Pair;
}

function SeatTile({
  selected,
  unavailable,
  candidate,
  children,
}: {
  selected: boolean;
  unavailable?: boolean;
  candidate?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "pointer-events-none relative grid h-[1.05rem] w-[90%] max-w-6 place-items-center rounded-md border text-[0.55rem] tabular-nums leading-none before:absolute before:inset-x-1 before:-bottom-[3px] before:border-b before:content-['']",
        "border-foreground/30 before:border-foreground/25",
        unavailable && "border-border bg-muted before:border-border",
        selected &&
          "border-brand bg-brand/25 font-semibold text-foreground before:border-brand",
        candidate && "border-brand bg-brand/18 before:border-brand",
      )}
    >
      {children}
    </span>
  );
}

export default function SeatSightline({
  className,
  currency = "EUR",
  defaultPair = firstPair,
  locale = "en-GB",
  occupied = [],
  onBook,
  onPairChange,
  price = 12,
  subtitle,
  title,
}: SeatSightlineProps) {
  const allowed = ({ column, row }: Pair) =>
    row >= 0 &&
    row < 8 &&
    column >= 0 &&
    column < 11 &&
    column !== 5 &&
    !(occupied[row]?.[column] || occupied[row]?.[column + 1]);
  const [picked, setPicked] = useState<Pair | null>(() =>
    allowed(defaultPair)
      ? defaultPair
      : (rowIds
          .flatMap((row) => columnIds.map((column) => ({ column, row })))
          .find(allowed) ?? null),
  );
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [preview, setPreview] = useState(false);
  const [cinemaChrome, setCinemaChrome] = useState(false);
  const [bounds, setBounds] = useState({ height: 0, panel: 0, width: 0 });
  const scene = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLFieldSetElement>(null);
  const seats = useRef(new Map<number, HTMLButtonElement>());
  const grip = useRef<MapDrag | null>(null);
  const lookDrag = useRef<{ id: number; start: number; origin: number } | null>(
    null,
  );
  const camera = useMotionValue(0);
  const look = useMotionValue(0);
  const travel = useRef<ReturnType<typeof animate> | null>(null);
  const reduced = useReducedMotion();
  const mapFade = useTransform(camera, [0, 0.08, 0.25], [1, 0.8, 0]);
  const roomFade = useTransform(camera, [0, 0.035, 0.18], [0, 0, 1]);
  const stripFade = useTransform(camera, [0.83, 1], [0, 1]);
  const yShift = Math.max(0, (bounds.height - bounds.panel) / 2 - 13);
  const xShift = Math.max(0, (bounds.width - 352) / 2 - 15);
  const headerY = useTransform(camera, [0.09, 0.76], [0, -yShift]);
  const footerY = useTransform(camera, [0.09, 0.86], [0, yShift]);
  const titleX = useTransform(camera, [0.09, 0.76], [0, -xShift]);
  const countX = useTransform(camera, [0.09, 0.76], [0, xShift]);
  const held = picked ?? firstPair;
  const money = new Intl.NumberFormat(locale, { currency, style: "currency" });
  useMotionValueEvent(camera, "change", (value) => {
    setCinemaChrome(value > 0.14);
  });
  const isSelected = (row: number, column: number) =>
    picked?.row === row &&
    (column === picked.column || column === picked.column + 1);

  useEffect(() => {
    const element = scene.current;
    if (!element) {
      return;
    }
    const update = () =>
      setBounds({
        height: element.clientHeight,
        panel: panel.current?.clientHeight ?? 362,
        width: element.clientWidth,
      });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (panel.current) {
      observer.observe(panel.current);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => travel.current?.stop(), []);

  const commit = (pair: Pair) => {
    if (!allowed(pair) || same(picked, pair)) {
      return;
    }
    setPicked(pair);
    onPairChange?.(pair);
  };

  const toggle = () => {
    if (!picked) {
      return;
    }
    const next = !preview;
    setPreview(next);
    travel.current?.stop();
    if (!next) {
      lookDrag.current = null;
    }
    if (reduced) {
      camera.set(next ? 1 : 0);
      if (!next) {
        look.set(0);
      }
    } else {
      travel.current = animate(camera, next ? 1 : 0, {
        duration: (next ? 2.85 : 2.2) * Math.abs(Number(next) - camera.get()),
        ease: [0.39, 0.06, 0.28, 1],
        onComplete: () => {
          if (!next) {
            look.set(0);
          }
        },
      });
    }
  };

  const findPair = (x: number, y: number): Pair | null => {
    const rect = map.current?.getBoundingClientRect();
    if (
      !rect ||
      x < rect.left ||
      x > rect.right ||
      y < rect.top ||
      y > rect.bottom
    ) {
      return null;
    }
    let closest: Pair | null = null;
    let distance = 48;
    for (const [id, button] of seats.current) {
      const row = Math.floor(id / 12);
      const column = id % 12;
      if (!allowed({ column, row })) {
        continue;
      }
      const cell = button.getBoundingClientRect();
      const neighbor = seats.current.get(id + 1)?.getBoundingClientRect();
      if (!neighbor) {
        continue;
      }
      const rank = Math.hypot(
        x - (cell.left + neighbor.right) / 2,
        (y - cell.top - cell.height / 2) * 1.2,
      );
      if (rank < distance) {
        closest = { column, row };
        distance = rank;
      }
    }
    return closest;
  };

  const dragGhost = (
    event: PointerEvent<HTMLDivElement>,
    drag: MapDrag,
  ): Ghost | null => {
    const rect = scene.current?.getBoundingClientRect();
    if (!rect) {
      return null;
    }
    const x = event.clientX + drag.dx;
    const y = event.clientY + drag.dy;
    return {
      origin: drag.origin,
      target: findPair(x, y),
      x: x - rect.left,
      y: y - rect.top,
    };
  };

  const start = (event: PointerEvent<HTMLDivElement>) => {
    const rect = scene.current?.getBoundingClientRect();
    if (!event.isPrimary || event.button !== 0 || !rect) {
      return;
    }
    const target = event.target as HTMLElement;
    if (
      preview &&
      camera.get() >= 0.95 &&
      target.closest("[data-auditorium-view]")
    ) {
      event.preventDefault();
      lookDrag.current = {
        id: event.pointerId,
        origin: look.get(),
        start: event.clientX,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (preview || camera.get() > 0.01 || !picked) {
      return;
    }
    const button = target.closest<HTMLButtonElement>("button[data-held-seat]");
    if (!button) {
      return;
    }
    const first = seats.current
      .get(seatKey(picked.row, picked.column))
      ?.getBoundingClientRect();
    const second = seats.current
      .get(seatKey(picked.row, picked.column + 1))
      ?.getBoundingClientRect();
    if (!(first && second)) {
      return;
    }
    const drag = {
      dx: (first.left + second.right) / 2 - event.clientX,
      dy: first.top + first.height / 2 - event.clientY,
      id: event.pointerId,
      origin: picked,
    };
    button.focus({ preventScroll: true });
    grip.current = drag;
    event.currentTarget.setPointerCapture(event.pointerId);
    setGhost(dragGhost(event, drag));
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const view = lookDrag.current;
    if (view?.id === event.pointerId) {
      look.set(clampLook(view.origin - (event.clientX - view.start) / 125));
    }
    const drag = grip.current;
    if (drag?.id === event.pointerId) {
      setGhost(dragGhost(event, drag));
    }
  };

  const finish = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (lookDrag.current?.id === event.pointerId) {
      lookDrag.current = null;
    }
    const drag = grip.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    grip.current = null;
    setGhost(null);
    const target = cancelled ? null : dragGhost(event, drag)?.target;
    if (target) {
      commit(target);
      seats.current
        .get(seatKey(target.row, target.column))
        ?.focus({ preventScroll: true });
    }
  };

  const seatKeys = (
    event: KeyboardEvent<HTMLButtonElement>,
    row: number,
    column: number,
  ) => {
    let dr = 0;
    let dc = 0;
    if (event.key === "ArrowRight") {
      dc = 1;
    } else if (event.key === "ArrowLeft") {
      dc = -1;
    } else if (event.key === "ArrowUp") {
      dr = -1;
    } else if (event.key === "ArrowDown") {
      dr = 1;
    } else {
      return;
    }
    event.preventDefault();
    let next = { column: column + dc, row: row + dr };
    while (
      !allowed(next) &&
      next.row >= 0 &&
      next.row < 8 &&
      next.column >= 0 &&
      next.column < 11
    ) {
      next = { column: next.column + dc, row: next.row + dr };
    }
    if (allowed(next)) {
      seats.current.get(seatKey(next.row, next.column))?.focus();
    }
  };

  return (
    <div
      className={cn(
        "relative isolate grid min-h-[26rem] w-full place-items-center overflow-hidden",
        className,
      )}
      data-mode={preview ? "preview" : "seats"}
      data-seat-sightline=""
      onLostPointerCapture={(event) => finish(event, true)}
      onPointerCancel={(event) => finish(event, true)}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      ref={scene}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        data-cinema-frame=""
        style={{ opacity: roomFade }}
      >
        <Cinema camera={camera} look={look} selection={held} title={title} />
      </motion.div>
      {preview ? (
        // biome-ignore lint/a11y/noNoninteractiveElementInteractions: The named drag plane has a keyboard pan equivalent.
        <section
          aria-label="Auditorium view. Use left and right arrow keys to look around"
          className="focus-ring absolute inset-0 cursor-grab touch-none select-none outline-none focus-visible:ring-inset active:cursor-grabbing"
          data-auditorium-view=""
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              look.set(
                clampLook(
                  look.get() + (event.key === "ArrowRight" ? 0.2 : -0.2),
                ),
              );
            }
          }}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard panning shares this drag surface.
          tabIndex={0}
        />
      ) : null}
      <div
        className="pointer-events-none relative flex min-h-[362px] w-[calc(100%_-_2rem)] max-w-[352px] flex-col justify-between [@media(max-height:390px)]:min-h-[320px]"
        ref={panel}
      >
        <motion.header
          className={cn(
            "flex items-start justify-between gap-5",
            cinemaChrome && "text-on-brand",
          )}
          style={{ y: headerY }}
        >
          <motion.div className="min-w-0" style={{ x: titleX }}>
            <div className="truncate font-semibold text-sm tracking-tight">
              {title}
            </div>
            {subtitle ? (
              <div className="truncate text-[0.65rem] opacity-70">
                {subtitle}
              </div>
            ) : null}
          </motion.div>
          <motion.span
            className={cn(
              "shrink-0 rounded-full border border-border bg-muted px-3 py-1 font-medium text-[0.65rem]",
              cinemaChrome && "border-on-brand/25 bg-btn-drop",
            )}
            style={{ x: countX }}
          >
            {picked ? "2 tickets" : "No tickets"}
          </motion.span>
        </motion.header>
        <motion.div
          className="pointer-events-auto select-none"
          inert={preview}
          style={{ opacity: mapFade }}
        >
          <div className="mx-6 mb-2 pt-1.5 text-center font-medium text-[0.53rem] text-muted-foreground uppercase tracking-[0.22em] [background-image:radial-gradient(ellipse_at_50%_0%,var(--color-primary),transparent_73%)]">
            <svg
              aria-hidden="true"
              className="mx-auto h-3 w-full overflow-visible text-foreground/30"
              fill="none"
              preserveAspectRatio="none"
              viewBox="0 0 280 12"
            >
              <path d="M1 10Q140 -7 279 10" stroke="currentColor" />
            </svg>
            Screen
          </div>
          <fieldset aria-label="Seat map" className="min-w-0" ref={map}>
            {rowIds.map((row) => (
              <div
                className="grid h-[1.55rem] grid-cols-[0.6rem_repeat(6,minmax(0,1fr))_0.85rem_repeat(6,minmax(0,1fr))_0.6rem] items-center gap-x-[2px] [@media(max-height:390px)]:h-[1.25rem]"
                key={row}
              >
                <span
                  aria-hidden="true"
                  className="text-center text-[0.55rem] text-muted-foreground"
                >
                  {rowLabel(row)}
                </span>
                {columnIds.map((column) => {
                  const selected = isSelected(row, column);
                  const occupiedSeat = occupied[row]?.[column];
                  const target = ghost?.target;
                  const candidate =
                    target?.row === row &&
                    (column === target.column || column === target.column + 1);
                  const anchor = { column, row };
                  const shown = selected && !ghost;
                  return (
                    <button
                      aria-disabled={!(allowed(anchor) || selected)}
                      aria-label={`Row ${rowLabel(row)}, seat ${column + 1}${occupiedSeat ? ", taken" : ""}`}
                      aria-pressed={selected}
                      className={cn(
                        "focus-ring grid size-full place-items-center rounded-sm outline-none",
                        selected
                          ? "cursor-grab touch-none active:cursor-grabbing"
                          : "cursor-default",
                      )}
                      data-held-seat={selected ? "" : undefined}
                      data-seat={`${rowLabel(row)}${column + 1}`}
                      key={column}
                      onClick={(event) => {
                        if (event.detail === 0) {
                          commit(anchor);
                        }
                      }}
                      onKeyDown={(event) => seatKeys(event, row, column)}
                      ref={(node) => {
                        const id = seatKey(row, column);
                        if (node) {
                          seats.current.set(id, node);
                        } else {
                          seats.current.delete(id);
                        }
                      }}
                      style={{ gridColumn: column + (column > 5 ? 3 : 2) }}
                      tabIndex={picked && same(picked, anchor) ? 0 : -1}
                      type="button"
                    >
                      <SeatTile
                        candidate={candidate}
                        selected={shown}
                        unavailable={occupiedSeat}
                      >
                        {shown ? column + 1 : null}
                      </SeatTile>
                    </button>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="col-start-[15] text-center text-[0.55rem] text-muted-foreground"
                >
                  {rowLabel(row)}
                </span>
              </div>
            ))}
          </fieldset>
          <div
            aria-hidden="true"
            className="mt-2 flex justify-center gap-3 text-[0.6rem] text-muted-foreground"
          >
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-sm border border-foreground/40" />
              Free
            </span>
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-sm border border-border bg-muted" />
              Taken
            </span>
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-sm bg-brand" />
              Yours
            </span>
          </div>
        </motion.div>
        <motion.footer className="relative" style={{ y: footerY }}>
          <motion.div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-full mb-5 flex items-center justify-center gap-0.5 rounded-xl bg-btn-drop px-2 py-1 backdrop-blur-md"
            data-sightline-row=""
            style={{ opacity: stripFade }}
          >
            <span className="px-1 text-[0.55rem] text-on-brand">
              {rowLabel(held.row)}
            </span>
            {columnIds.map((column) => {
              const selected = isSelected(held.row, column);
              return (
                <div
                  className={cn(
                    "relative flex w-full max-w-6 justify-center text-on-brand",
                    column === 6 && "ml-2",
                  )}
                  key={column}
                >
                  <span
                    className={cn(
                      "grid size-full min-h-3.5 place-items-center rounded-[4px] border border-on-brand/45 text-[0.55rem]",
                      occupied[held.row]?.[column] && "bg-on-brand/25",
                      selected &&
                        "border-brand bg-brand/25 font-semibold text-foreground",
                    )}
                  >
                    {selected ? column + 1 : null}
                  </span>
                </div>
              );
            })}
          </motion.div>
          <div
            aria-live="polite"
            className={cn(
              "flex justify-between gap-2 border-border border-t pt-2 pb-1.5 text-[0.65rem]",
              cinemaChrome && "border-on-brand/20 text-on-brand",
            )}
            data-reservation-summary=""
          >
            <span>
              {picked
                ? `Row ${rowLabel(picked.row)} · Seats ${range(picked)}`
                : "No available pair"}
            </span>
            {picked ? (
              <span className="opacity-70">2 × {money.format(price)}</span>
            ) : null}
          </div>
          <div className="pointer-events-auto grid grid-cols-[auto_1fr] gap-1.5">
            <button
              className={cn(
                "focus-ring state-transition flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-muted px-4 font-medium text-xs outline-none hover:bg-primary",
                cinemaChrome &&
                  "border-on-brand/30 bg-btn-drop text-on-brand backdrop-blur-md hover:bg-btn-drop",
              )}
              disabled={!picked}
              onClick={toggle}
              type="button"
            >
              {preview ? (
                <Armchair aria-hidden="true" className="size-3" />
              ) : (
                <Box aria-hidden="true" className="size-3" />
              )}
              {preview ? "Seats" : "Preview"}
            </button>
            <button
              className={cn(
                "focus-ring state-transition flex h-10 items-center justify-center rounded-full bg-foreground px-3 font-semibold text-background text-xs outline-none enabled:hover:opacity-85",
                cinemaChrome && "bg-on-brand text-warning-foreground",
              )}
              disabled={!(picked && onBook)}
              onClick={() => picked && onBook?.(picked)}
              type="button"
            >
              Book seats · {money.format(2 * price)}
            </button>
          </div>
        </motion.footer>
      </div>
      {ghost ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10"
          style={{ x: ghost.x, y: ghost.y }}
        >
          <div className="-translate-x-1/2 -translate-y-1/2">
            {ghost.target ? (
              <div className="overlay-surface absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-popover px-2.5 py-1 font-semibold text-[0.63rem] text-popover-foreground">
                Row {rowLabel(ghost.target.row)} · {range(ghost.target)}
              </div>
            ) : null}
            <div className={cn("flex gap-0.5", !ghost.target && "opacity-55")}>
              {[0, 1].map((offset) => (
                <span
                  className="grid h-5 w-6 place-items-center rounded-md border border-brand bg-card font-semibold text-[0.62rem] text-foreground"
                  key={offset}
                >
                  {(ghost.target ?? ghost.origin).column + offset + 1}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
