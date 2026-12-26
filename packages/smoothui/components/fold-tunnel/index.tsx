"use client";

import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  createTunnelRenderer,
  type TunnelMotion,
  type TunnelOptics,
  tunnelIndex,
} from "./renderer";

export interface FoldTunnelItem {
  href?: string;
  /** Accessible title for the card and optional link. */
  label: string;
  /** Optional texture animation. Disabled for reduced motion. */
  motion?: TunnelMotion;
  /** Square artwork is recommended. Remote images need CORS for WebGL. */
  src: string;
}

export interface FoldTunnelProps extends Omit<
  ComponentPropsWithRef<"section">,
  "children"
> {
  /** Allow a brief initial drift before resting. */
  autoPlay?: boolean;
  /** Height multiplier for artwork around the center (0.75–1.6). */
  centerHeight?: number;
  /** Strength of the door hinge during an impulse. */
  fold?: number;
  /** Separation of the outer colour channels. */
  fringe?: number;
  /** Colour spilling just outside a card. */
  haze?: number;
  items: readonly FoldTunnelItem[];
  /** Region name. */
  label?: string;
  /** Still artwork shown during startup, before the native fallback is needed. */
  loadingPreview?: ReactNode;
  /** Strength of the moving Prism Mosaic lenses at both edges (0 disables them). */
  prism?: number;
  /** Spacing multiplier, from 0.75 to 1.6. */
  spacing?: number;
  /** Cards per second. */
  speed?: number;
  /** Horizontal compression of the sampled image near the canvas edge. */
  stretch?: number;
  /** Set to both to also capture vertical wheel input. */
  wheel?: "horizontal" | "both" | "off";
}

interface Drag {
  active: boolean;
  id: number;
  lastX: number;
  position: number;
  scale: number;
  time: number;
  x: number;
  y: number;
}

export default function FoldTunnel({
  items,
  label = "Image tunnel",
  loadingPreview,
  autoPlay = true,
  centerHeight = 1,
  speed = 0.55,
  spacing = 1,
  prism = 0,
  fold = 1,
  stretch = 0.85,
  fringe = 0.75,
  haze = 0.8,
  wheel = "horizontal",
  className,
  ...props
}: FoldTunnelProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<Drag | null>(null);
  const state = useRef({
    bend: 0,
    bendVelocity: 0,
    direction: 1,
    position: 0,
    target: null as number | null,
    velocity: 0,
  });
  const invalidate = useRef(() => {
    // The effect installs the scheduler once the canvas is mounted.
  });
  const [canvasReady, setCanvasReady] = useState(false);
  const [rendererUnavailable, setRendererUnavailable] = useState(false);
  const usesLoadingPreview = Boolean(loadingPreview);
  const loading = usesLoadingPreview && !canvasReady && !rendererUnavailable;
  const activePresentation = canvasReady ? "ready" : "fallback";
  const introUntil = useRef<number | null>(null);
  const [touching, setTouching] = useState(false);
  const [current, setCurrent] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const reduced = useReducedMotion();
  const settings = useRef({
    autoPlay,
    optics: { centerHeight, fold, fringe, haze, prism, spacing, stretch },
    reduced,
    speed,
  });

  useEffect(() => {
    const optics: TunnelOptics = {
      centerHeight: Math.min(1.6, Math.max(0.75, centerHeight)),
      fold: Math.max(0, fold),
      fringe: Math.max(0, fringe),
      haze: Math.max(0, haze),
      prism: Math.max(0, Math.min(1.5, prism)),
      spacing: Math.min(1.6, Math.max(0.75, spacing)),
      stretch: Math.max(0, stretch),
    };
    settings.current = { autoPlay, optics, reduced, speed };
    invalidate.current();
  }, [
    autoPlay,
    centerHeight,
    fold,
    fringe,
    haze,
    prism,
    reduced,
    spacing,
    speed,
    stretch,
  ]);

  useEffect(() => {
    const element = canvas.current;
    const container = stage.current;
    if (!(element && container && items.length)) {
      return;
    }
    let frame = 0;
    let last = 0;
    let published = -1;
    let visible = false;
    let lost = false;
    let ready = false;
    let sceneTime = 0;
    const hasMotion = items.some((item) => item.motion);
    const motion = state.current;
    const queue = () => {
      if (!frame && visible && !document.hidden && !lost) {
        frame = requestAnimationFrame(tick);
      }
    };
    const renderer = createTunnelRenderer(element, items, queue);
    if (!renderer) {
      setCanvasReady(false);
      setRendererUnavailable(true);
      return;
    }
    const failRenderer = () => {
      lost = true;
      cancelAnimationFrame(frame);
      frame = 0;
      setCanvasReady(false);
      setRendererUnavailable(true);
    };
    let loadDeadline: number | undefined;
    const canPaint = () => {
      if (ready || !usesLoadingPreview) {
        return true;
      }
      const status = renderer.initialFrameStatus(motion.position);
      if (status === "failed") {
        failRenderer();
      }
      return status === "ready";
    };
    const shouldContinue = (time: number, drift: number) =>
      drift > 0 ||
      (introUntil.current ?? 0) > time ||
      motion.target !== null ||
      Math.abs(motion.velocity) > 0.02 ||
      Math.abs(motion.bend) > 0.003;
    const advanceMotion = (
      dt: number,
      cruiseSpeed: number,
      held: boolean,
      reducedMotion: boolean,
    ) => {
      if (motion.target !== null) {
        const distance = motion.target - motion.position;
        if (reducedMotion || Math.abs(distance) < 0.006) {
          motion.position = motion.target;
          motion.target = null;
        } else {
          motion.position += distance * (1 - Math.exp(-dt * 13));
        }
      } else if (!(held || reducedMotion)) {
        motion.position += (cruiseSpeed + motion.velocity) * dt;
      }
      motion.velocity *= Math.exp(-dt * (held ? 11 : 5.2));
      const goal = reducedMotion ? 0 : Math.tanh(motion.velocity * 0.22) * 2.6;
      // Analytic critically damped spring, including changes in the drag force.
      const offset = motion.bend - goal;
      const spring = motion.bendVelocity + 19 * offset;
      const decay = Math.exp(-19 * dt);
      motion.bend = goal + (offset + spring * dt) * decay;
      motion.bendVelocity = (motion.bendVelocity - 19 * spring * dt) * decay;
      if (reducedMotion) {
        motion.velocity = 0;
        motion.bend = 0;
        motion.bendVelocity = 0;
      }
    };
    function tick(time: number) {
      frame = 0;
      if (!canPaint()) {
        return;
      }
      const dt = last ? Math.min((time - last) / 1000, 0.032) : 1 / 60;
      last = time;
      const options = settings.current;
      const pointer = drag.current;
      const drift =
        options.autoPlay && !options.reduced && !pointer
          ? Math.max(0, Math.min(1, ((introUntil.current ?? 0) - time) / 450))
          : 0;
      advanceMotion(
        dt,
        drift * options.speed,
        Boolean(pointer),
        Boolean(options.reduced),
      );
      const animating =
        (options.optics.prism > 0 || hasMotion) && !options.reduced;
      if (animating) {
        sceneTime += dt;
      }
      const painted = renderer?.draw(
        motion.position,
        motion.bend,
        motion.direction,
        options.optics,
        options.reduced ? 0 : sceneTime,
      );
      if (painted && !ready) {
        ready = true;
        window.clearTimeout(loadDeadline);
        setRendererUnavailable(false);
        introUntil.current ??=
          options.autoPlay && !options.reduced ? time + 2600 : 0;
        setCanvasReady(true);
      }
      const index = tunnelIndex(motion.position, items.length);
      if (published !== index) {
        published = index;
        setCurrent(index);
      }
      if (shouldContinue(time, drift) || (animating && painted)) {
        queue();
      } else {
        last = 0;
      }
    }

    invalidate.current = queue;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        if (
          usesLoadingPreview &&
          !ready &&
          !lost &&
          loadDeadline === undefined
        ) {
          loadDeadline = window.setTimeout(failRenderer, 6500);
        }
        queue();
      } else {
        window.clearTimeout(loadDeadline);
        loadDeadline = undefined;
        stop();
      }
    });
    const resize = new ResizeObserver(queue);
    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        queue();
      }
    };
    const onLost = failRenderer;
    visibility.observe(container);
    resize.observe(element);
    element.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      invalidate.current = () => undefined;
      window.clearTimeout(loadDeadline);
      stop();
      visibility.disconnect();
      resize.disconnect();
      element.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.destroy();
    };
  }, [items, usesLoadingPreview]);

  useEffect(() => {
    const element = stage.current;
    if (!(element && canvasReady) || wheel === "off") {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || drag.current) {
        return;
      }
      const { deltaX, deltaY } = event;
      let delta = wheel === "both" ? deltaY : 0;
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        delta = deltaX;
      }
      if (!delta) {
        return;
      }
      event.preventDefault();
      introUntil.current = 0;
      const direction = Math.sign(delta);
      const motion = state.current;
      motion.direction = direction;
      if (settings.current.reduced) {
        motion.target = Math.round(motion.position) + direction;
      } else {
        let unit = 1;
        if (event.deltaMode === 1) {
          unit = 16;
        }
        if (event.deltaMode === 2) {
          unit = element.clientWidth;
        }
        const pixels = delta * unit;
        motion.target = null;
        motion.velocity = Math.max(
          -11,
          Math.min(11, motion.velocity + pixels / 44),
        );
      }
      invalidate.current();
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [canvasReady, wheel]);

  const step = (direction: number) => {
    const motion = state.current;
    introUntil.current = 0;
    motion.direction = direction;
    motion.target = Math.round(motion.target ?? motion.position) + direction;
    motion.velocity = reduced ? 0 : direction * 4.8;
    const next = tunnelIndex(motion.target, items.length);
    setAnnouncement(
      `${items[next]?.label ?? ""}, ${next + 1} of ${items.length}`,
    );
    invalidate.current();
  };

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!(canvasReady && event.isPrimary && event.button === 0)) {
      return;
    }
    introUntil.current = 0;
    drag.current = {
      active: false,
      id: event.pointerId,
      lastX: event.clientX,
      position: state.current.position,
      scale: 8 / Math.max(400, event.currentTarget.clientWidth),
      time: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = drag.current;
    if (pointer?.id !== event.pointerId) {
      return;
    }
    const distance = pointer.x - event.clientX;
    if (!pointer.active && Math.abs(distance) < 5) {
      return;
    }
    if (!pointer.active) {
      if (Math.abs(event.clientY - pointer.y) > Math.abs(distance)) {
        drag.current = null;
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      pointer.active = true;
      setTouching(true);
    }
    const motion = state.current;
    const dx = pointer.lastX - event.clientX;
    const position = pointer.position + distance * pointer.scale;
    motion.target = null;
    motion.position = reduced ? Math.round(position) : position;
    if (dx) {
      motion.direction = Math.sign(dx);
    }
    motion.velocity = Math.max(
      -14,
      Math.min(
        14,
        (dx * pointer.scale) /
          Math.max(0.012, (event.timeStamp - pointer.time) / 1000),
      ),
    );
    pointer.lastX = event.clientX;
    pointer.time = event.timeStamp;
    invalidate.current();
  };

  const release = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = drag.current;
    if (pointer?.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    setTouching(false);
    if (event.type !== "pointerup" || event.timeStamp - pointer.time > 90) {
      state.current.velocity = 0;
    }
    if (pointer.active) {
      const index = tunnelIndex(state.current.position, items.length);
      setAnnouncement(
        `${items[index]?.label ?? ""}, ${index + 1} of ${items.length}`,
      );
    }
    invalidate.current();
  };

  const handleArrows = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }
  };

  const selected = items[current];
  return (
    <section
      aria-busy={loading || undefined}
      aria-label={label}
      className={cn(
        "relative flex h-80 min-w-0 flex-col text-foreground",
        className,
      )}
      {...props}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: The canvas group has keyboard and pointer navigation, not a button action. */}
      {/* biome-ignore lint/a11y/useSemanticElements: The canvas group has no form controls, so fieldset would be misleading. */}
      <div
        aria-label={
          canvasReady && !selected?.href
            ? "Browse images with the arrow keys"
            : undefined
        }
        className={cn(
          "relative min-h-0 flex-1 touch-pan-y",
          canvasReady &&
            !selected?.href &&
            "focus-ring outline-none focus-visible:ring-inset",
          canvasReady &&
            (touching ? "cursor-grabbing select-none" : "cursor-grab"),
        )}
        onKeyDown={canvasReady && !selected?.href ? handleArrows : undefined}
        onFocus={
          canvasReady && !selected?.href
            ? () => {
                introUntil.current = 0;
              }
            : undefined
        }
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerDown={start}
        onPointerLeave={(event) => {
          if (!drag.current?.active) {
            release(event);
          }
        }}
        onPointerMove={move}
        onPointerUp={release}
        data-tunnel-state={loading ? "loading" : activePresentation}
        ref={stage}
        role="group"
        tabIndex={canvasReady && !selected?.href ? 0 : undefined}
      >
        {loading ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid place-items-center"
            data-tunnel-loading=""
          >
            {loadingPreview}
          </div>
        ) : null}
        <canvas
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 size-full",
            !canvasReady && "invisible",
          )}
          ref={canvas}
        />
        <ul
          aria-label={canvasReady || loading ? undefined : "Browse images"}
          tabIndex={canvasReady || loading ? undefined : 0}
          className={cn(
            canvasReady || loading
              ? "sr-only"
              : "focus-ring absolute inset-x-0 top-1/2 flex -translate-y-1/2 snap-x gap-2 overflow-x-auto px-3 py-1 outline-none focus-visible:ring-inset",
          )}
        >
          {items.map(({ src, label: title, href }, index) => {
            const image = (
              <img
                alt={title}
                className="aspect-square w-full rounded-xl object-cover"
                draggable={false}
                src={src}
              />
            );
            let content = image;
            if (canvasReady || loading) {
              content = (
                <span aria-current={index === current || undefined}>
                  {title}
                </span>
              );
            } else if (href) {
              content = (
                <a
                  className="focus-ring block rounded-xl outline-none"
                  href={href}
                >
                  {image}
                </a>
              );
            }
            return (
              <li
                className={cn(
                  !(canvasReady || loading) &&
                    "w-32 shrink-0 snap-center sm:w-40",
                )}
                key={`${src}-${title}`}
              >
                {content}
              </li>
            );
          })}
        </ul>
        {canvasReady && selected?.href ? (
          <a
            aria-label={selected.label}
            className="focus-ring group -translate-1/2 absolute top-1/2 left-1/2 z-10 h-1/5 min-h-10 w-11 rounded-sm outline-none"
            href={selected.href}
            onFocus={() => {
              introUntil.current = 0;
            }}
            onKeyDown={handleArrows}
          >
            <span className="overlay-surface absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-3 py-1.5 text-popover-foreground text-sm group-focus-visible:block">
              {selected.label}
            </span>
          </a>
        ) : null}
      </div>
      <output aria-live="polite" className="sr-only">
        {announcement}
      </output>
    </section>
  );
}
