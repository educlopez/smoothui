"use client";

import { cn } from "@repo/smoothui-utils";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_DEFAULT,
} from "../../lib/animation";

export interface InkFilterOption {
  disabled?: boolean;
  label: string;
  value: string;
}

export type InkFiltersProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  count: number;
  defaultValue?: readonly string[];
  formatCount?: (count: number) => string;
  options: readonly InkFilterOption[];
  onValueChange?: (values: string[]) => void;
  resultsLabel?: string;
  value?: readonly string[];
};

interface Piece {
  active: boolean;
  height: number;
  id: string;
  join: number;
  rtl: boolean;
  width: number;
  x: number;
  y: number;
}

const EMPTY: readonly string[] = [];
const resultId = "results";
const overlap = 12;
const motionPreference = "(prefers-reduced-motion: reduce)";
const travel = { ...SPRING_DEFAULT, bounce: 0, duration: 0.3 };
const rise = { duration: 0.2, ease: EASE_OUT };
const flow = { duration: 0.36, ease: EASE_OUT, times: [0, 0.26, 0.63, 1] };
const retract = { duration: 0.31, ease: EASE_OUT };
const merge = { delay: 0.22, duration: 0.12, ease: EASE_OUT };
const releaseSeam = { duration: 0.14, ease: EASE_OUT };
const crossfade = {
  duration: 0.32,
  ease: EASE_OUT,
  times: [0, 0.13, 0.8, 1],
};
const clear = "inset(0 0 0 0)";
const pill =
  "relative z-10 inline-flex min-h-(--sui-control) max-w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm sm:px-4";
const idleOutline =
  "me-2 text-foreground before:pointer-events-none before:absolute before:inset-0 before:rounded-full before:border before:border-input before:content-[''] hover:before:border-foreground/50 motion-safe:before:transition-transform motion-safe:hover:before:[transform:scaleX(1.035)_scaleY(.9)_skewY(3deg)]";
const filterKey = (value: string) => `filter:${value}`;

const preferReducedMotion = () =>
  window.matchMedia?.(motionPreference).matches ?? false;

function subscribeToMotionPreference(update: () => void) {
  const query = window.matchMedia?.(motionPreference);
  query?.addEventListener("change", update);
  return () => query?.removeEventListener("change", update);
}

function readPieces(group: HTMLDivElement): Piece[] {
  const rtl = getComputedStyle(group).direction === "rtl";
  const pieces: Piece[] = [];
  for (const element of group.querySelectorAll<HTMLElement>(
    "[data-ink-piece]",
  )) {
    const id = element.dataset.inkPiece;
    if (!(id && element.offsetWidth)) {
      continue;
    }
    const active =
      id === resultId || element.getAttribute("aria-pressed") === "true";
    const previous = pieces.at(-1);
    const x = element.offsetLeft;
    const y = element.offsetTop;
    const height = element.offsetHeight;
    const width = element.offsetWidth;
    const adjacent = previous && Math.abs(y - previous.y) < 1;
    const join = active && adjacent && previous.active ? overlap : 0;
    pieces.push({
      active,
      height,
      id,
      join,
      rtl,
      width: width + join,
      x: rtl ? x : x - join,
      y,
    });
  }
  return pieces;
}

function samePieces(before: Piece[], after: Piece[]) {
  return (
    before.length === after.length &&
    after.every((part, index) => {
      const old = before[index];
      return (
        old &&
        old.id === part.id &&
        old.active === part.active &&
        old.join === part.join &&
        old.rtl === part.rtl &&
        old.x === part.x &&
        old.y === part.y &&
        old.width === part.width &&
        old.height === part.height
      );
    })
  );
}

export default function InkFilters({
  className,
  count,
  defaultValue = EMPTY,
  formatCount = String,
  onValueChange,
  options,
  resultsLabel = "results",
  value,
  ...props
}: InkFiltersProps) {
  const [picked, setPicked] = useState(defaultValue);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [hovered, setHovered] = useState<string>();
  const group = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<HTMLButtonElement>(null);
  const inkId = useId();
  const motionReduced = useReducedMotion();
  const mediaReduced = useSyncExternalStore(
    subscribeToMotionPreference,
    preferReducedMotion,
    () => false,
  );
  const reduced = motionReduced || mediaReduced;
  const selected = value ?? picked;
  const active = Array.from(new Set(selected)).flatMap((id) => {
    const option = options.find((item) => item.value === id);
    return option ? [option] : [];
  });
  const idle = options.filter((option) => !selected.includes(option.value));
  const displayCount = formatCount(count);

  // biome-ignore lint/correctness/useExhaustiveDependencies: layout must be remeasured after React reorders selected chips or changes the displayed count.
  useLayoutEffect(() => {
    const node = group.current;
    if (!node) {
      return;
    }
    const measure = () => {
      const next = readPieces(node);
      setPieces((current) => (samePieces(current, next) ? current : next));
    };
    measure();
    const focused = restoreFocus.current;
    if (
      focused &&
      document.activeElement === document.body &&
      node.contains(focused)
    ) {
      focused.focus({ preventScroll: true });
    }
    restoreFocus.current = null;
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    for (const element of node.querySelectorAll("[data-ink-piece]")) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, [options, selected, displayCount]);

  const transition = reduced ? DURATION_INSTANT : travel;
  const ready = pieces.length > 0;
  const rtl = pieces[0]?.rtl ?? props.dir === "rtl";
  const hiddenLabel = rtl ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";

  return (
    // biome-ignore lint/a11y/useSemanticElements: fieldset adds an anonymous layout box and changes the geometry used by the decoration plane.
    <div
      aria-label="Filter results"
      {...props}
      className={cn(
        "relative isolate flex w-fit max-w-full flex-wrap items-center gap-y-2",
        className,
      )}
      ref={group}
      role="group"
    >
      <svg className="pointer-events-none absolute size-0" aria-hidden="true">
        <defs>
          <filter height="300%" id={inkId} width="140%" x="-20%" y="-100%">
            <feGaussianBlur
              in="SourceGraphic"
              result="edge"
              stdDeviation="3.5"
            />
            <feColorMatrix
              in="edge"
              result="ink"
              type="matrix"
              values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 26 -11.5"
            />
            <feComposite in="SourceGraphic" in2="ink" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 motion-safe:[filter:var(--ink-filter)]"
        data-ink-layer=""
        style={{ "--ink-filter": `url(#${inkId})` } as CSSProperties}
      >
        {pieces.map((piece, index) => {
          const opening = piece.active && piece.id !== resultId && !reduced;
          const flexing =
            hovered !== undefined &&
            (hovered === piece.id || hovered === pieces[index - 1]?.id);
          const seam = flexing ? releaseSeam : merge;
          return (
            <motion.span
              animate={{ x: piece.x, y: piece.y }}
              className="absolute top-0 left-0"
              initial={false}
              key={piece.id}
              style={{ height: piece.height, width: piece.width }}
              transition={transition}
            >
              <motion.span
                animate={{
                  opacity: piece.active ? 1 : 0,
                  scaleX: opening
                    ? [null, 0.24, 0.72, 1]
                    : Number(piece.active),
                  scaleY: opening
                    ? [null, 0.46, 0.89, 1]
                    : Number(piece.active),
                }}
                className="absolute inset-0 origin-left rounded-full bg-foreground rtl:origin-right"
                data-ink-blob={piece.id}
                initial={false}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : {
                        opacity: piece.active
                          ? { duration: 0.02 }
                          : { delay: 0.12, duration: 0.17 },
                        scaleX: opening ? flow : retract,
                        scaleY: opening ? flow : retract,
                      }
                }
              />
              <AnimatePresence initial={false}>
                {piece.join > 0 ? (
                  <motion.span
                    animate={{ opacity: flexing ? 0 : 1 }}
                    className="absolute inset-y-0 bg-foreground"
                    data-ink-seam=""
                    exit={{
                      opacity: 0,
                      transition: reduced
                        ? DURATION_INSTANT
                        : { duration: 0.08 },
                    }}
                    initial={reduced ? false : { opacity: 0 }}
                    style={{
                      insetInlineStart: piece.join - piece.height / 2,
                      width: piece.height - piece.join,
                    }}
                    transition={reduced ? DURATION_INSTANT : seam}
                  />
                ) : null}
              </AnimatePresence>
            </motion.span>
          );
        })}
      </div>
      <motion.span
        aria-hidden="true"
        className={cn(
          pill,
          "text-background",
          !ready && "bg-foreground",
          active.length === 0 && "me-2",
        )}
        data-ink-piece={resultId}
        layout={reduced ? false : "position"}
        transition={transition}
      >
        <span className="relative inline-grid h-5 overflow-hidden font-semibold tabular-nums">
          <AnimatePresence initial={false}>
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="col-start-1 row-start-1"
              exit={reduced ? undefined : { opacity: 0, y: "-90%" }}
              initial={reduced ? false : { opacity: 0, y: "90%" }}
              key={displayCount}
              transition={reduced ? DURATION_INSTANT : rise}
            >
              {displayCount}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="ms-1.5 opacity-65">{resultsLabel}</span>
      </motion.span>
      {[...active, ...idle].map((option, index) => {
        const pressed = selected.includes(option.value);
        const lastActive = active.at(-1)?.value === option.value;
        return (
          <motion.button
            aria-label={option.label}
            aria-pressed={pressed}
            className={cn(
              pill,
              "focus-ring state-transition border border-transparent font-medium outline-none disabled:cursor-not-allowed disabled:opacity-50",
              pressed
                ? cn(
                    "text-foreground",
                    !ready && "bg-foreground",
                    lastActive && "me-2",
                  )
                : idleOutline,
            )}
            data-ink-piece={filterKey(option.value)}
            disabled={option.disabled}
            key={option.value}
            layout={reduced ? false : "position"}
            onClick={(event) => {
              const next = pressed
                ? selected.filter((item) => item !== option.value)
                : [...selected, option.value];
              setHovered(undefined);
              const destination = pressed
                ? active.length -
                  1 +
                  options
                    .filter((item) => !next.includes(item.value))
                    .findIndex((item) => item.value === option.value)
                : active.length;
              const caption =
                event.currentTarget.querySelector<HTMLElement>(
                  "[data-ink-caption]",
                );
              if (!reduced && caption && index !== destination) {
                animate(caption, { opacity: [1, 0, 0, 1] }, crossfade);
              }
              if (document.activeElement === event.currentTarget) {
                restoreFocus.current = event.currentTarget;
              }
              setPicked(next);
              onValueChange?.(next);
            }}
            onPointerEnter={(event) => {
              if (pressed && !reduced && event.pointerType === "mouse") {
                setHovered(filterKey(option.value));
              }
            }}
            onPointerLeave={() => setHovered(undefined)}
            transition={transition}
            type="button"
          >
            <span
              aria-hidden="true"
              className="relative min-w-0 truncate"
              data-ink-caption=""
            >
              {option.label}
              <motion.span
                animate={{ clipPath: pressed ? clear : hiddenLabel }}
                className="pointer-events-none absolute inset-0 truncate text-background"
                initial={false}
                transition={
                  reduced
                    ? DURATION_INSTANT
                    : { ...retract, delay: pressed ? 0.07 : 0 }
                }
              >
                {option.label}
              </motion.span>
            </span>
            {pressed && ready ? (
              <motion.span
                animate={{ opacity: 1 }}
                aria-hidden="true"
                className="pointer-events-none absolute start-0 h-4 w-px bg-background/25"
                initial={reduced ? false : { opacity: 0 }}
                transition={reduced ? DURATION_INSTANT : merge}
              />
            ) : null}
          </motion.button>
        );
      })}
      <span className="sr-only" role="status">
        {displayCount} {resultsLabel}
      </span>
    </div>
  );
}
