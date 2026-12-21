"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";

export interface HingedFrame {
  image: ReactNode;
  label: string;
}
export interface HingedPhotoProps {
  className?: string;
  cover: HingedFrame;
  photos: readonly HingedFrame[];
}

function PhotoHalf({ photo, left }: { photo: HingedFrame; left: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className={cn(
          "absolute inset-y-0 w-[200%] [&_img]:object-cover",
          left ? "left-0" : "right-0",
        )}
      >
        {photo.image}
      </div>
    </div>
  );
}

interface FoldGesture {
  angle: number;
  dragged: boolean;
  lastTime: number;
  lastX: number;
  next: number;
  pointer: number;
  travel: number;
  velocity: number;
  x: number;
}
const bound = (value: number) => Math.max(0, Math.min(1, value));
const project = (angle: number) => (1 - Math.cos(bound(angle) * Math.PI)) / 2;

export default function HingedPhoto({
  className,
  cover,
  photos,
}: HingedPhotoProps) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [opening, setOpening] = useState(false);
  const [pointerMode, setPointerMode] = useState(false);
  const state = useRef(false);
  const gesture = useRef<FoldGesture | null>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const skipClick = useRef(false);
  const progress = useMotionValue(0);
  const rotation = useTransform(progress, [0, 1], [0, -180]);
  const offset = useTransform(progress, (p) => `${project(p) * 50}%`);
  const crease = useTransform(
    progress,
    [0, 0.13, 0.48, 0.83, 1],
    [0, 0.18, 0.79, 0.17, 0],
  );
  const gleam = useTransform(
    progress,
    [0, 0.18, 0.52, 0.78, 1],
    [0, 0.08, 0.56, 0.11, 0],
  );
  const transfer = useTransform(
    progress,
    [0, 0.07, 0.24, 0.47],
    [0, 0, 0.62, 1],
  );
  const diffusion = useTransform(
    progress,
    [0.07, 0.28, 0.47],
    ["blur(0px)", "blur(5px)", "blur(0px)"],
  );
  const reveal = useTransform(progress, [0.07, 0.4], ["0%", "124%"]);
  const mask = useTransform(
    reveal,
    (value) =>
      `linear-gradient(90deg, black calc(${value} - 23%), transparent ${value})`,
  );
  const task = useRef<ReturnType<typeof animate> | null>(null);
  useEffect(() => () => task.current?.stop(), []);
  const next = photos[index % Math.max(1, photos.length)];

  function settle(open: boolean, speed = 0, cancelled = false) {
    if (!next) {
      return;
    }
    const wasOpen = state.current;
    state.current = open;
    setOpening(open);
    const target = open ? 1 : 0;
    task.current?.stop();
    function finish() {
      if (wasOpen && !open && !cancelled) {
        setIndex((i) => i + 1);
      }
    }
    if (reduced) {
      progress.set(target);
      finish();
    } else {
      task.current = animate(progress, target, {
        damping: 31,
        mass: 0.76,
        onComplete: finish,
        restDelta: 0.002,
        restSpeed: 0.01,
        stiffness: 340,
        type: "spring",
        velocity: Math.max(-3.2, Math.min(3.2, speed)),
      });
    }
  }

  return (
    <button
      aria-expanded={opening}
      aria-label={opening ? "Close photo" : "Open photo"}
      className={cn(
        "relative block aspect-[1.4] w-full max-w-[28rem] touch-pan-y select-none rounded-xl outline-none",
        !pointerMode && "focus-ring",
        className,
      )}
      disabled={!next}
      onBlur={() => setPointerMode(false)}
      onDragStart={(event) => event.preventDefault()}
      onClick={() => {
        if (skipClick.current) {
          skipClick.current = false;
          return;
        }
        settle(!state.current);
      }}
      onKeyDown={(event) => {
        setPointerMode(false);
        skipClick.current = false;
        if (event.key === "Escape" && gesture.current) {
          gesture.current = null;
          skipClick.current = true;
          settle(state.current, 0, true);
        }
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || !leaf.current) {
          return;
        }
        skipClick.current = false;
        setPointerMode(true);
        task.current?.stop();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = {
          angle: progress.get(),
          dragged: false,
          lastTime: event.timeStamp,
          lastX: event.clientX,
          next: progress.get(),
          pointer: event.pointerId,
          travel: Math.max(1, leaf.current.offsetWidth * 1.48),
          velocity: 0,
          x: event.clientX,
        };
      }}
      onPointerMove={(event) => {
        const drag = gesture.current;
        if (drag?.pointer !== event.pointerId) {
          return;
        }
        const dx = event.clientX - drag.x;
        if (!drag.dragged && Math.abs(dx) < 5) {
          return;
        }
        drag.dragged = true;
        const aim = bound(project(drag.angle) - dx / drag.travel);
        drag.next = Math.acos(1 - 2 * aim) / Math.PI;
        const elapsed = Math.max(8, event.timeStamp - drag.lastTime);
        const speed =
          ((-(event.clientX - drag.lastX) / drag.travel) * 1000) / elapsed;
        drag.velocity = 0.52 * drag.velocity + 0.48 * speed;
        drag.lastX = event.clientX;
        drag.lastTime = event.timeStamp;
        if (!reduced) {
          progress.set(drag.next);
        }
      }}
      onPointerUp={(event) => {
        const drag = gesture.current;
        if (drag?.pointer !== event.pointerId) {
          return;
        }
        gesture.current = null;
        if (drag.dragged) {
          skipClick.current = true;
          const velocity =
            event.timeStamp - drag.lastTime < 95 ? drag.velocity : 0;
          const predicted = drag.next + velocity * 0.13;
          const opens = predicted > (state.current ? 0.48 : 0.35);
          settle(opens, velocity);
        }
      }}
      onPointerCancel={() => {
        if (!gesture.current) {
          return;
        }
        gesture.current = null;
        skipClick.current = true;
        settle(state.current, 0, true);
      }}
      onLostPointerCapture={() => {
        if (!gesture.current) {
          return;
        }
        gesture.current = null;
        skipClick.current = true;
        settle(state.current, 0, true);
      }}
      type="button"
      data-hinged-photo=""
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid place-items-center [perspective-origin:50%_46%] [perspective:760px]"
      >
        <motion.div
          className="relative aspect-[.73] w-[41%] [transform-style:preserve-3d]"
          style={{ x: offset }}
          ref={leaf}
        >
          {next ? (
            <div
              data-hinged-grab="fixed"
              className="pointer-events-auto absolute inset-0 cursor-ew-resize overflow-hidden rounded-r-lg bg-card active:cursor-grabbing"
            >
              <PhotoHalf photo={next} left={false} />
              <motion.div
                className="pointer-events-none absolute inset-0 bg-linear-to-r from-foreground/30 via-transparent to-transparent"
                style={{ opacity: crease }}
              />
            </div>
          ) : null}
          <motion.div
            data-hinged-leaf=""
            className="absolute inset-0 origin-left [transform-style:preserve-3d]"
            style={{ rotateY: rotation }}
          >
            <div
              data-hinged-grab="cover"
              className="pointer-events-auto absolute inset-0 cursor-ew-resize overflow-hidden rounded-lg bg-card [backface-visibility:hidden] [transform:translateZ(.7px)] active:cursor-grabbing [&_img]:pointer-events-none [&_img]:object-cover"
            >
              {cover.image}
              {next ? (
                <motion.div
                  className="absolute inset-0"
                  style={{
                    filter: diffusion,
                    maskImage: mask,
                    opacity: transfer,
                  }}
                >
                  <PhotoHalf photo={next} left />
                </motion.div>
              ) : null}
              <motion.div
                className="pointer-events-none absolute inset-0 bg-linear-to-l from-on-brand/45 via-transparent to-foreground/34"
                style={{ opacity: gleam }}
              />
            </div>
            {next ? (
              <div
                data-hinged-grab="inner"
                className="pointer-events-auto absolute inset-0 cursor-ew-resize overflow-hidden rounded-l-lg bg-card [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(.7px)] active:cursor-grabbing"
              >
                <PhotoHalf photo={next} left />
                <motion.div
                  className="pointer-events-none absolute inset-0 bg-linear-to-l from-foreground/45 via-transparent to-transparent"
                  style={{ opacity: crease }}
                />
                <motion.div
                  className="pointer-events-none absolute inset-0 bg-linear-to-l from-on-brand/35 to-transparent"
                  style={{ opacity: gleam }}
                />
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      </div>
      <span role="status" className="sr-only">
        {opening ? next?.label : cover.label}
      </span>
    </button>
  );
}
