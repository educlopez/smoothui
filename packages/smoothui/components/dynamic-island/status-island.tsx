"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { IslandSurface } from "./island-surface";
import { PALETTES, type Palette, type Press } from "./press-glow";

const LEAVE_DWELL = 900;
const GLOW_ORIGIN = { x: 26, y: 26 };

export interface StatusIslandProps {
  className?: string;
  detail: ReactNode;
  label: string;
  onToggle?: (open: boolean) => void;
  /** Optional controlled open state, useful in a sequence of status scenes. */
  openOverride?: boolean;
  palette?: Palette;
  pill: ReactNode;
  /** Optional externally selected view (song, settings, or reading). */
  sceneContent?: ReactNode;
  sceneKey?: string;
}

/** The portfolio's resting pill and expandable status card, with caller-owned content. */
export function StatusIsland({
  className,
  detail,
  label,
  onToggle,
  openOverride,
  palette = PALETTES.warm,
  pill,
  sceneContent,
  sceneKey = "status",
}: StatusIslandProps) {
  const reduce = useReducedMotion();
  const [openScene, setOpenScene] = useState<string | null>(null);
  const external = sceneContent !== undefined;
  const open = !external && (openOverride ?? openScene === sceneKey);
  const [press, setPress] = useState<Press | null>(null);
  const pressId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const focused = useRef(false);
  const hovered = useRef(false);

  const previousOverride = useRef({ open: openOverride, scene: sceneKey });
  useEffect(() => {
    const previous = previousOverride.current;
    previousOverride.current = { open: openOverride, scene: sceneKey };
    if (
      !external &&
      previous.scene === sceneKey &&
      previous.open !== undefined &&
      openOverride !== undefined &&
      previous.open !== openOverride
    ) {
      pressId.current += 1;
      setPress({ id: pressId.current, ...GLOW_ORIGIN });
    }
  }, [external, openOverride, sceneKey]);

  const cancelClose = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const change = (next: boolean, focus = false) => {
    cancelClose();
    if (external || open === next) {
      return;
    }
    restoreFocus.current = focus;
    pressId.current += 1;
    setPress({ id: pressId.current, ...GLOW_ORIGIN });
    setOpenScene(next ? sceneKey : null);
    onToggle?.(next);
  };

  const scheduleClose = () => {
    cancelClose();
    if (open && !focused.current && !hovered.current) {
      timer.current = setTimeout(() => change(false), LEAVE_DWELL);
    }
  };

  useEffect(() => {
    if (sceneKey) {
      cancelClose();
    }
    return cancelClose;
  }, [cancelClose, sceneKey]);

  useLayoutEffect(() => {
    if (!restoreFocus.current) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      restoreFocus.current = false;
      shell.current
        ?.querySelector<HTMLButtonElement>(
          `[data-status-trigger="${open}"]:not([inert] *)`,
        )
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const content = open ? detail : pill;
  const status = open ? "open" : "closed";

  return (
    <IslandSurface
      className={className}
      contentKey={`${sceneKey}-${status}`}
      data-status-island={external ? undefined : status}
      drag={open && !reduce ? "y" : false}
      dragConstraints={{ bottom: 0, top: 0 }}
      dragElastic={{ bottom: 0.08, top: 0.5 }}
      glow={external ? undefined : { palette, press }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          focused.current = false;
          scheduleClose();
        }
      }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -16 || info.velocity.y < -300) {
          change(false, focused.current);
        }
      }}
      onFocus={() => {
        focused.current = true;
        cancelClose();
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          change(false, true);
        }
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          hovered.current = true;
          change(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          hovered.current = false;
          scheduleClose();
        }
      }}
      ref={shell}
    >
      {external ? (
        (sceneContent ?? null)
      ) : (
        <motion.button
          aria-expanded={open}
          aria-label={label}
          className="focus-ring block pointer-coarse:min-h-(--sui-control) w-full touch-manipulation rounded-lg outline-none focus-visible:ring-inset"
          onClick={(event) => change(!open, event.detail === 0)}
          data-status-trigger={open}
          type="button"
          whileTap={reduce ? undefined : { scale: 0.95 }}
        >
          {content}
        </motion.button>
      )}
    </IslandSurface>
  );
}
