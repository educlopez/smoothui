"use client";

import { cn } from "@repo/smoothui-utils";
import { gsap } from "gsap";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION } from "../../lib/animation";
import { type Direction, waveFront } from "./wave-front";

export type WaveShiftProps = ComponentPropsWithRef<"div"> & {
  scene: string | number;
  direction?: Direction;
  origin?: number;
};

interface Layer {
  content: ReactNode;
  id: WaveShiftProps["scene"];
}
interface Incoming extends Layer {
  direction: Direction;
  pivot: number;
}
interface Layers {
  base: Layer;
  incoming?: Incoming;
}

export default function WaveShift({
  scene,
  direction = "up",
  origin = 50,
  children,
  className,
  ...props
}: WaveShiftProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const overlay = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const displacement = useRef<SVGFEDisplacementMapElement>(null);
  const timeline = useRef<gsap.core.Timeline>(undefined);
  const [layers, setLayers] = useState<Layers>(() => ({
    base: { content: children, id: scene },
  }));
  const { base, incoming } = layers;

  useLayoutEffect(() => {
    if (reduced) {
      if (base.id !== scene || incoming || base.content !== children) {
        setLayers({ base: { content: children, id: scene } });
      }
      return;
    }
    if (incoming) {
      return;
    }
    if (base.id === scene) {
      if (base.content !== children) {
        setLayers({ base: { content: children, id: scene } });
      }
      return;
    }
    setLayers({
      base,
      incoming: {
        content: children,
        direction,
        id: scene,
        pivot: Number.isFinite(origin)
          ? Math.min(100, Math.max(0, origin))
          : 50,
      },
    });
  }, [base, children, direction, incoming, origin, reduced, scene]);

  useLayoutEffect(() => {
    const panel = overlay.current;
    const image = surface.current;
    const map = displacement.current;
    if (!(incoming && panel && image && map)) {
      return;
    }
    const progress = { bend: 0, reveal: 0 };
    const paint = () => {
      panel.style.clipPath = waveFront(
        progress.reveal,
        incoming.direction,
        incoming.pivot,
      );
      map.setAttribute("scale", progress.bend.toFixed(2));
    };
    const finish = (forward: boolean) => {
      setLayers((value) =>
        value.incoming === incoming
          ? { base: forward ? incoming : value.base }
          : value,
      );
    };
    const clock = gsap.timeline({
      onComplete: () => finish(true),
      onReverseComplete: () => finish(false),
      onUpdate: paint,
      paused: true,
    });
    clock
      .to(
        progress,
        { duration: DURATION.complex, ease: "power1.inOut", reveal: 1 },
        0,
      )
      .to(progress, { bend: 16, duration: DURATION.fast, ease: "sine.out" }, 0)
      .to(
        progress,
        {
          bend: 0,
          duration: DURATION.complex - DURATION.fast,
          ease: "sine.inOut",
        },
        DURATION.fast,
      );
    image.style.filter = `url("#${id}")`;
    paint();
    timeline.current = clock;
    return () => {
      clock.kill();
      map.setAttribute("scale", "0");
      panel.style.removeProperty("clip-path");
      image.style.removeProperty("filter");
      timeline.current = undefined;
    };
  }, [id, incoming]);

  useLayoutEffect(() => {
    const clock = timeline.current;
    if (!(incoming && clock) || reduced) {
      return;
    }
    if (scene !== base.id) {
      clock.play();
    } else if (clock.progress() > 0) {
      clock.reverse();
    } else {
      setLayers({ base });
    }
  }, [base, incoming, reduced, scene]);

  return (
    <div
      {...props}
      className={cn("relative isolate grid overflow-hidden", className)}
      data-wave-shift={incoming ? "moving" : "rest"}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <filter
            colorInterpolationFilters="sRGB"
            id={id}
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
          >
            <feTurbulence
              baseFrequency={
                incoming?.direction === "right" ? "0.025 0.009" : "0.009 0.025"
              }
              numOctaves="1"
              result="surface"
              seed="9"
              type="fractalNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="surface"
              ref={displacement}
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      {(incoming ? [base, incoming] : [base]).map((layer) => {
        const entering = layer === incoming;
        return (
          <div
            className={cn(
              "relative col-start-1 row-start-1",
              entering && "z-10",
            )}
            data-wave-layer={entering ? "incoming" : "base"}
            inert={Boolean(incoming)}
            key={`${typeof layer.id}:${layer.id}`}
            ref={entering ? overlay : undefined}
          >
            <div className="size-full" ref={entering ? surface : undefined}>
              {layer.id === scene ? children : layer.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
