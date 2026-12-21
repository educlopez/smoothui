"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  DURATION,
  DURATION_INSTANT,
  EASE_OUT,
  SPRING_SNAPPY,
} from "../../lib/animation";

export interface PhotoStackPhoto {
  alt: string;
  id: string;
  /** Optional caption shown over the front card. */
  name?: string;
  role?: string;
  src: string;
}

export interface PhotoStackProps {
  className?: string;
  /** Fired after the top card is sent to the back, with the new id order. */
  onCycle?: (order: string[]) => void;
  /** Cards to stack. The first item starts on top. */
  photos: PhotoStackPhoto[];
}

const POSITIONS = [
  { rotate: 0, scale: 1, x: 0, y: 0 },
  { rotate: 6, scale: 0.96, x: 12, y: 7 },
  { rotate: -6, scale: 0.92, x: -12, y: 12 },
];
const DRAG_SLOP = 8;

export default function PhotoStack({
  className,
  photos,
  onCycle,
}: PhotoStackProps) {
  const reduce = useReducedMotion();
  const descriptionId = useId();
  const [history, setHistory] = useState<string[]>([]);
  const [held, setHeld] = useState(false);
  const x = useMotionValue(0);
  const rotation = useTransform(x, [-144, 0, 144], [-13, 0, 13]);
  const lift = useTransform(x, (n) => 1 + Math.min(Math.abs(n) / 1600, 0.045));
  const alpha = useMotionValue(1);
  const playback = useRef<ReturnType<typeof animate>>(undefined);
  const fade = useRef<ReturnType<typeof animate>>(undefined);
  const lock = useRef(false);
  const suppressClick = useRef(false);
  const gesture = useRef<{ id: number; x: number; delta: number }>(undefined);

  useEffect(
    () => () => {
      playback.current?.stop();
      fade.current?.stop();
    },
    [],
  );

  const available = new Map(photos.map((photo) => [photo.id, photo]));
  const order = [...history.filter((id) => available.has(id))];
  for (const id of available.keys()) {
    if (!order.includes(id)) {
      order.push(id);
    }
  }
  const front = available.get(order[0]);
  const enabled = order.length > 1;
  const frontId = front?.id;

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset the reused Motion values only when the new front photo commits.
  useLayoutEffect(() => {
    playback.current?.stop();
    fade.current?.stop();
    x.jump(0);
    alpha.jump(1);
    lock.current = false;
  }, [alpha, frontId, x]);

  function cycle(current: string[], direction: number, width: number) {
    if (lock.current || current.length < 2) {
      return;
    }
    const finish = () => {
      const next = [...current.slice(1), current[0]];
      setHistory(next);
      onCycle?.(next);
    };
    if (reduce) {
      finish();
      return;
    }
    lock.current = true;
    const transition = { duration: DURATION.default, ease: EASE_OUT };
    fade.current = animate(alpha, 0, transition);
    playback.current = animate(
      x,
      direction * Math.max(width * 0.82, Math.abs(x.get()) + 36),
      { ...transition, onComplete: finish },
    );
  }

  function cancel() {
    gesture.current = undefined;
    suppressClick.current = true;
    setHeld(false);
    playback.current?.stop();
    if (reduce) {
      x.jump(0);
    } else {
      playback.current = animate(x, 0, SPRING_SNAPPY);
    }
  }

  function grab(event: PointerEvent<HTMLButtonElement>) {
    if (lock.current || !event.isPrimary || event.button !== 0) {
      return;
    }
    suppressClick.current = false;
    playback.current?.stop();
    x.jump(0);
    gesture.current = { delta: 0, id: event.pointerId, x: event.clientX };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    drag.delta = event.clientX - drag.x;
    if (Math.abs(drag.delta) >= DRAG_SLOP) {
      suppressClick.current = true;
      setHeld(true);
    }
    if (!reduce && suppressClick.current) {
      x.set(drag.delta);
    }
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    gesture.current = undefined;
    setHeld(false);
    if (suppressClick.current) {
      cycle(order, Math.sign(drag.delta) || 1, event.currentTarget.offsetWidth);
    }
  }

  if (!front) {
    return null;
  }

  return (
    <div
      className={cn("relative h-72 w-56 max-w-full select-none", className)}
      data-photo-stack=""
    >
      {order.map((id, position) => {
        const photo = available.get(id);
        if (!photo) {
          return null;
        }
        const visible = position < POSITIONS.length;
        const rest = POSITIONS[Math.min(position, POSITIONS.length - 1)];
        const isFront = position === 0;
        return (
          <motion.div
            animate={{ ...rest, opacity: visible ? 1 : 0 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            initial={false}
            key={photo.id}
            style={{ zIndex: photos.length - position }}
            transition={reduce ? DURATION_INSTANT : SPRING_SNAPPY}
          >
            <motion.div
              className={cn(
                "relative size-full overflow-hidden rounded-xl border border-border bg-card shadow-sm",
                isFront && (held ? "shadow-xl" : "shadow-md"),
              )}
              data-front-photo={isFront ? photo.id : undefined}
              style={
                isFront
                  ? { opacity: alpha, rotate: rotation, scale: lift, x }
                  : undefined
              }
            >
              <img
                alt=""
                className="size-full object-cover"
                draggable={false}
                src={photo.src}
              />
              {isFront && Boolean(photo.name || photo.role) && (
                <div className="overlay-surface absolute inset-x-2 bottom-2 rounded-lg bg-popover/90 px-3 py-2 text-popover-foreground backdrop-blur-md">
                  {Boolean(photo.name) && (
                    <p className="font-semibold text-sm">{photo.name}</p>
                  )}
                  {Boolean(photo.role) && (
                    <p className="text-muted-foreground text-xs">
                      {photo.role}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        );
      })}
      {enabled ? (
        <button
          aria-describedby={front.role ? descriptionId : undefined}
          aria-label={`${front.name ?? front.alt} — next photo`}
          className="focus-ring absolute inset-0 z-10 cursor-grab touch-pan-y rounded-xl outline-none active:cursor-grabbing"
          data-photo-stack-control=""
          onClick={(event) => {
            if (event.detail === 0 || !suppressClick.current) {
              cycle(order, 1, event.currentTarget.offsetWidth);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && gesture.current) {
              cancel();
            }
          }}
          onLostPointerCapture={(event) => {
            if (gesture.current?.id === event.pointerId) {
              cancel();
            }
          }}
          onPointerCancel={cancel}
          onPointerDown={grab}
          onPointerMove={move}
          onPointerUp={release}
          style={{ zIndex: photos.length + 1 }}
          type="button"
        />
      ) : (
        <span className="sr-only">{front.alt}</span>
      )}
      {Boolean(front.role) && (
        <span className="sr-only" id={descriptionId}>
          {front.role}
        </span>
      )}
    </div>
  );
}
