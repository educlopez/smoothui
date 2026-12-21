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
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "../../lib/animation";
import type { DetentDialProps, DetentMode } from "./index";

const ROW_ANGLE = 3.68;
const RAD = Math.PI / 180;
const KNOB_SWEEP = 264;
const CENTER_DEAD_ZONE = 10;
const DRAG_THRESHOLD = 2;
const TICKS = Array.from({ length: 41 }, (_, index) => index);
const TICK_START = 48;
const TICK_END = 312;

const unwrap = (degrees: number) => ((degrees + 540) % 360) - 180;

function angleAt(event: PointerEvent<HTMLButtonElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  return Math.hypot(x, y) < CENTER_DEAD_ZONE ? null : Math.atan2(x, -y) / RAD;
}

function OrbitLabel({
  active,
  index,
  item,
  onPick,
  position,
  visible,
}: {
  active: boolean;
  index: number;
  item: DetentMode;
  onPick: (index: number) => void;
  position: MotionValue<number>;
  visible: boolean;
}) {
  const transform = useTransform(position, (value) => {
    const sweep = (index - value) * ROW_ANGLE;
    const curve = sweep * RAD;
    const radius = 1 / Math.sin(ROW_ANGLE * RAD);
    const x = radius * (1 - Math.cos(curve));
    const y = radius * Math.sin(curve);
    return `translate3d(calc(var(--detent-row) * ${x}), calc(var(--detent-row) * ${y}), 0) rotate(${-sweep}deg)`;
  });
  const opacity = useTransform(position, (value) => {
    const distance = Math.abs(index - value);
    return Math.max(0, 1 - distance * 0.6 + Math.max(0, distance - 1) * 0.34);
  });

  return (
    <motion.button
      aria-hidden={!visible}
      aria-label={`Show ${item.label}`}
      aria-pressed={active}
      className="focus-ring absolute inset-x-0 top-1/2 min-h-10 origin-left -translate-y-1/2 cursor-pointer rounded-sm text-left outline-none"
      inert={!visible}
      onClick={() => onPick(index)}
      style={{ opacity, transform }}
      tabIndex={-1}
      type="button"
    >
      {item.label}
    </motion.button>
  );
}

interface Gesture {
  angle: number | null;
  id: number;
  moved: boolean;
  position: number;
  travel: number;
}

export default function DetentOrbit({
  className,
  defaultMode,
  modes,
  onModeChange,
  title = "Build for",
}: Omit<DetentDialProps, "variant">) {
  const descriptionId = useId();
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      modes.findIndex(({ id }) => id === defaultMode),
    ),
  );
  const [preview, setPreview] = useState<number | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const reduced = useReducedMotion();
  const last = Math.max(0, modes.length - 1);
  const clamp = (value: number) => Math.min(last, Math.max(0, value));
  const index = clamp(picked);
  const position = useMotionValue(index);
  const degreesPerMode = KNOB_SWEEP / Math.max(1, last);
  const needle = useTransform(
    position,
    (value) => -KNOB_SWEEP / 2 + value * degreesPerMode,
  );
  const shown = clamp(preview ?? index);
  const mode = modes[shown];

  if (!mode) {
    return null;
  }

  const settle = (next: number) => {
    position.stop();
    if (reduced) {
      position.jump(next);
    } else {
      animate(position, next, { duration: 0.24, ease: EASE_OUT });
    }
  };

  const select = (nextIndex: number) => {
    const next = clamp(nextIndex);
    setPreview(null);
    settle(next);
    if (next !== index) {
      setPicked(next);
      onModeChange?.(modes[next]);
    }
  };

  const cancel = () => {
    if (gesture.current) {
      suppressClick.current = true;
      gesture.current = null;
      setPreview(null);
      settle(index);
    }
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = gesture.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    const angle = angleAt(event);
    if (angle === null || drag.angle === null) {
      drag.angle = angle;
      return;
    }
    const delta = unwrap(angle - drag.angle);
    drag.angle = angle;
    drag.travel += delta;
    drag.moved ||= Math.abs(drag.travel) >= DRAG_THRESHOLD;
    drag.position = clamp(drag.position + delta / degreesPerMode);
    const next = Math.round(drag.position);
    position.set(drag.position);
    setPreview(next);
  };

  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case "Escape":
        cancel();
        break;
      case "Home":
        event.preventDefault();
        cancel();
        select(0);
        break;
      case "End":
        event.preventDefault();
        cancel();
        select(last);
        break;
      case "ArrowUp":
      case "ArrowRight":
        event.preventDefault();
        cancel();
        select(index + 1);
        break;
      case "ArrowDown":
      case "ArrowLeft":
        event.preventDefault();
        cancel();
        select(index - 1);
        break;
      default:
        break;
    }
  };

  return (
    <section
      aria-label={title}
      className={cn(
        "@container relative mx-auto w-full max-w-5xl overflow-clip px-4 text-foreground sm:px-7",
        className,
      )}
      data-detent-mode={mode.id}
      data-detent-variant="orbit"
    >
      <div className="grid min-h-[24rem] @min-[44rem]:grid-cols-[minmax(0,1fr)_6.5rem] grid-cols-[minmax(0,1fr)_4.7rem] items-center @min-[44rem]:gap-5 gap-2">
        <h2 aria-live="polite" className="sr-only">
          {title} {modes[index]?.label}
        </h2>
        <div className="relative grid h-full min-w-0 @min-[44rem]:grid-cols-[auto_minmax(0,1fr)] content-center items-center @min-[44rem]:gap-3 gap-2 font-medium text-[clamp(1.44rem,5.75cqi,3.5rem)] leading-[1.04] tracking-[-.055em]">
          <span
            aria-hidden="true"
            className="absolute @min-[44rem]:relative @min-[44rem]:top-auto top-[calc(50%-4.4em)] left-0 z-10"
          >
            {title}
          </span>
          <div className="relative h-[1.12em] min-w-0 @min-[44rem]:[--detent-row:1.7em] [--detent-row:1.55em]">
            {modes.map((item, i) => (
              <OrbitLabel
                active={shown === i}
                index={i}
                item={item}
                key={item.id}
                onPick={select}
                position={position}
                visible={Math.abs(i - shown) < 3}
              />
            ))}
          </div>
          <p
            id={descriptionId}
            className="pointer-events-none absolute @min-[44rem]:top-[calc(50%+3.1rem)] @min-[44rem]:bottom-auto bottom-4 left-0 @min-[44rem]:w-[11rem] max-w-[15rem] @min-[44rem]:text-sm text-muted-foreground text-xs leading-relaxed tracking-normal"
          >
            {mode.description}
          </p>
        </div>

        <div className="relative isolate col-start-2 row-start-1 grid aspect-square w-full place-items-center">
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full text-muted-foreground"
            viewBox="0 0 100 100"
          >
            {TICKS.map((tick) => {
              const angle =
                TICK_START +
                (tick / (TICKS.length - 1)) * (TICK_END - TICK_START);
              return (
                <line
                  key={tick}
                  opacity={tick % 5 === 0 ? 0.8 : 0.35}
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.25"
                  transform={`rotate(${angle - 180} 50 50)`}
                  x1="50"
                  x2="50"
                  y1={tick % 5 === 0 ? "7" : "8.5"}
                  y2="4"
                />
              );
            })}
          </svg>
          <button
            aria-describedby={descriptionId}
            aria-label="Rotate mode dial"
            aria-valuemax={modes.length}
            aria-valuemin={1}
            aria-valuenow={shown + 1}
            aria-valuetext={mode.label}
            className="focus-ring relative isolate grid size-[75%] cursor-grab touch-none select-none place-items-center rounded-full border border-smooth-900/25 bg-[radial-gradient(circle_at_34%_22%,var(--color-smooth-800),var(--color-smooth-1000)_78%)] text-background shadow-[0_6px_12px_var(--color-btn-drop),inset_0_1px_2px_var(--color-smooth-50)] outline-none active:cursor-grabbing dark:border-smooth-600 dark:bg-[radial-gradient(circle_at_34%_22%,var(--color-smooth-400),var(--color-smooth-100)_75%)]"
            data-detent-grip=""
            onClick={(event) => {
              if (suppressClick.current && event.detail > 0) {
                suppressClick.current = false;
                return;
              }
              select(index === last ? 0 : index + 1);
            }}
            onKeyDown={keyDown}
            onLostPointerCapture={cancel}
            onPointerCancel={cancel}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) {
                return;
              }
              suppressClick.current = false;
              event.currentTarget.setPointerCapture(event.pointerId);
              position.stop();
              gesture.current = {
                angle: angleAt(event),
                id: event.pointerId,
                moved: false,
                position: position.get(),
                travel: 0,
              };
            }}
            onPointerMove={move}
            onPointerUp={(event) => {
              const drag = gesture.current;
              if (drag?.id !== event.pointerId) {
                return;
              }
              gesture.current = null;
              if (drag.moved) {
                suppressClick.current = true;
                select(Math.round(drag.position));
              }
            }}
            role="slider"
            type="button"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[9%] rounded-full border border-background/15 shadow-[inset_0_1px_2px_var(--color-btn-drop),0_1px_1px_var(--color-btn-drop)]"
            />
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[15%]"
              data-detent-needle=""
              style={{ rotate: needle }}
            >
              <span className="absolute top-0 left-1/2 h-[19%] w-[2px] -translate-x-1/2 rounded-full bg-brand shadow-[0_0_7px_var(--color-brand)]" />
            </motion.span>
          </button>
        </div>
      </div>
    </section>
  );
}
