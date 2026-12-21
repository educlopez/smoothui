"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION, EASE_IN_OUT, EASE_LINEAR } from "../../lib/animation";
import { MATERIAL_STILLS } from "./fallback";
import type { createSurface, Material, View } from "./renderer";

export type { Material } from "./renderer";

interface SurfaceProps {
  material: Material;
  onPrepared?: () => void;
  progress: MotionValue<number>;

  running: boolean;
  view: View;
}

const CREST = [0, -0.5, -0.85, -1, -0.6, 0, 0.6, 0.85, 0.6];

function materialClip(level: number, view: View) {
  const horizontal = view === "horizontal";
  if (level <= 0) {
    return horizontal ? "inset(0 100% 0 0)" : "inset(100% 0 0 0)";
  }
  if (level >= 1) {
    return "none";
  }

  const amplitude = Math.min(1.8, level * 100, (1 - level) * 100);
  const position = horizontal ? level * 100 : (1 - level) * 100;
  const edge = CREST.map((height, index) => {
    const across = (index / (CREST.length - 1)) * 100;
    const wave = position + height * amplitude;
    return horizontal ? `${wave}% ${across}%` : `${across}% ${wave}%`;
  });
  const ends = horizontal ? "0 100%, 0 0" : "100% 100%, 0 100%";
  return `polygon(${edge.join(", ")}, ${ends})`;
}

type SurfaceEngine = NonNullable<Awaited<ReturnType<typeof createSurface>>>;
function Surface({
  material,
  progress,
  view,
  running,
  onPrepared,
}: SurfaceProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [version, restore] = useState(0);

  const playing = useMotionValue(Number(running));
  const clipPath = useTransform(progress, (level) => materialClip(level, view));

  useEffect(() => playing.set(Number(running)), [playing, running]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let engine: SurfaceEngine | null = null;
    let loading = false,
      visible = false,
      frame = 0,
      last = 0,
      seconds = 2.8;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };
    const draw = () => {
      if (!(engine && visible) || document.hidden) {
        return;
      }
      const level = progress.get();
      engine.draw(view === "band" ? 2.8 + level * 1.6 : seconds, level);
    };
    function tick(now: number) {
      if (last === 0 || now - last >= 1000 / 32) {
        if (last) {
          seconds += Math.min(0.06, (now - last) / 1000);
        }
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function schedule() {
      stop();
      if (!visible || document.hidden) {
        return;
      }
      if (!engine) {
        if (!loading) {
          load();
        }
        return;
      }
      draw();
      if (playing.get()) {
        frame = requestAnimationFrame(tick);
      }
    }
    async function load() {
      loading = true;
      try {
        if (typeof WebGL2RenderingContext === "undefined") {
          return;
        }
        const module = await import("./renderer");
        if (signal.aborted) {
          return;
        }
        engine = await module.createSurface(
          canvas as HTMLCanvasElement,
          material,
          view,
          signal,
        );
        if (!engine) {
          return;
        }
        if (signal.aborted) {
          engine.dispose();
          engine = null;
          return;
        }
        schedule();
        setReady(true);
      } catch {
        engine?.dispose();
        engine = null;
      } finally {
        if (!signal.aborted) {
          onPrepared?.();
        }
      }
    }
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (engine && visible) {
              engine.resize();
              draw();
            }
          });
    resize?.observe(canvas);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            visible = entries.at(-1)?.isIntersecting ?? false;
            if (visible) {
              engine?.resize();
            }
            schedule();
          });
    // At rest the travelling band is outside the clip. Watch its stationary host.
    observer?.observe(
      view === "band"
        ? (canvas.parentElement?.parentElement ?? canvas)
        : canvas,
    );
    if (!observer) {
      visible = true;
      schedule();
    }
    const unsubscribe = progress.on("change", draw);

    const play = playing.on("change", schedule);
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
      setReady(false);
    };
    const restored = () => restore(version + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      controller.abort();
      stop();
      resize?.disconnect();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      play();

      unsubscribe();
      engine?.dispose();
    };
  }, [material, view, progress, playing, onPrepared, version]);
  return (
    <>
      {!ready && view !== "band" ? (
        <motion.span
          className="absolute inset-0 bg-center bg-cover bg-info"
          style={{
            backgroundImage: `url("${MATERIAL_STILLS[material]}")`,
            clipPath,
          }}
        />
      ) : null}
      <canvas
        ref={ref}
        data-renderer={ready ? "three" : "fallback"}
        className={cn(
          "pointer-events-none absolute inset-0 size-full",
          !ready && "invisible",
        )}
      />
    </>
  );
}

export type ElementFlowProps = Omit<
  ComponentPropsWithRef<"span">,
  "children"
> & {
  material?: Material;
  value?: number;
  active?: boolean;
  direction?: "up" | "right";
};

export default function ElementFlow({
  material = "water",
  value = 100,
  active = true,
  direction = "up",
  className,
  ...props
}: ElementFlowProps) {
  const target = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value)) / 100
    : 0;
  const progress = useMotionValue(target);
  const reduced = useReducedMotion();
  const view: View = direction === "right" ? "horizontal" : "fill";
  useEffect(() => {
    if (reduced || !active) {
      progress.jump(target);
      return;
    }
    if (target === progress.get()) {
      return;
    }
    const controls = animate(progress, target, {
      duration: DURATION.complex,
      ease: EASE_IN_OUT,
    });
    return () => controls.stop();
  }, [target, progress, reduced, active]);
  return (
    <span
      {...props}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 isolate block overflow-hidden rounded-[inherit]",
        className,
      )}
    >
      <Surface
        key={material}
        material={material}
        running={active && !reduced}
        progress={progress}
        view={view}
      />
    </span>
  );
}

export type ElementTransitionProps = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  material?: Material;
  active: boolean;
  before: ReactNode;
  after: ReactNode;
  playbackRate?: number;
};
export function ElementTransition({
  material = "water",
  active,
  before,
  after,
  playbackRate = 1,
  className,
  ...props
}: ElementTransitionProps) {
  const reduced = useReducedMotion();
  const progress = useMotionValue(Number(active));
  const [started, start] = useState(false);
  const [prepared, setPrepared] = useState<Material | null>(null);
  const onPrepared = useCallback(() => setPrepared(material), [material]);
  const rate = Number.isFinite(playbackRate)
    ? Math.min(2, Math.max(0.25, playbackRate))
    : 1;
  useEffect(() => {
    const target = Number(active);
    if (reduced) {
      progress.jump(target);
      return;
    }
    if (progress.get() === target) {
      return;
    }
    start(true);
    if (prepared !== material) {
      return;
    }
    const controls = animate(progress, target, {
      duration: DURATION.complex / rate,
      ease: EASE_LINEAR,
    });
    return () => controls.stop();
  }, [active, rate, progress, reduced, prepared, material]);
  const shift = useTransform(progress, [0.18, 0.82], ["100%", "0%"]);
  const undo = useTransform(progress, [0.18, 0.82], ["-100%", "0%"]);
  const sweep = useTransform(progress, [0, 1], ["215%", "-215%"]);
  return (
    <div
      {...props}
      className={cn("relative isolate grid overflow-hidden", className)}
    >
      <div
        aria-hidden={active}
        inert={active}
        className="col-start-1 row-start-1"
      >
        {before}
      </div>
      <motion.div
        inert={!active}
        aria-hidden={!active}
        className="col-start-1 row-start-1 overflow-hidden"
        style={{ y: shift }}
      >
        <motion.div className="size-full bg-background" style={{ y: undo }}>
          {after}
        </motion.div>
      </motion.div>
      {started && !reduced ? (
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <motion.div
            className="absolute inset-x-0 top-[32%] h-[36%] [mask-image:linear-gradient(transparent,currentColor_35%,currentColor_65%,transparent)]"
            style={{ y: sweep }}
          >
            <Surface
              material={material}
              view="band"
              progress={progress}
              running={false}
              onPrepared={onPrepared}
            />
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}
