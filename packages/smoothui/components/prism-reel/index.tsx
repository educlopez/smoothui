"use client";
import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { SPRING_DEFAULT } from "../../lib/animation";

interface Print {
  alt: string;
  caption?: string;
  src: string;
}
export type PrismReelProps = ComponentPropsWithRef<"div"> & {
  images: readonly Print[];
  onSelection?: (index: number) => void;
  initialIndex?: number;
};
// Each detent covers 7.64 degrees of the same horizontal cylinder.
const step = 0.133_28;
const radius = 870.36;
function Slide({
  image,
  index,
  position,
  selected,
  choose,
}: {
  image: Print;
  index: number;
  position: MotionValue<number>;
  selected: boolean;
  choose: (i: number) => void;
}) {
  const transform = useTransform(position, (v) => {
    const angle = (index - v) * step;
    return `translate3d(${(radius * Math.sin(angle)).toFixed(3)}px,0,${(radius * (Math.cos(angle) - 1)).toFixed(3)}px) rotateY(${angle.toFixed(5)}rad)`;
  });
  const filter = useTransform(
    position,
    (v) => `blur(${Math.min(4, Math.abs(index - v) * 0.8).toFixed(2)}px)`,
  );
  const opacity = useTransform(position, (v) =>
    Math.max(0, Math.min(1, 6.2 - Math.abs(index - v))),
  );
  return (
    <motion.button
      type="button"
      aria-label={image.alt}
      aria-pressed={selected}
      tabIndex={selected ? 0 : -1}
      className="focus-ring absolute -top-[61px] -left-[42px] flex h-[122px] w-[84px] flex-col gap-[3px] rounded-xl border border-card/70 bg-card/60 p-[3px] text-foreground shadow-[inset_0_0_0_1px_var(--color-card),2px_2px_0_var(--color-border),0_14px_24px_-12px_var(--color-btn-drop)] outline-none"
      style={{ filter, opacity, transform }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") {
          return;
        }
        e.preventDefault();
        const group = e.currentTarget.closest("fieldset");
        choose(index + (e.key === "ArrowLeft" ? -1 : 1));
        requestAnimationFrame(() =>
          group
            ?.querySelector<HTMLButtonElement>("[aria-pressed=true]")
            ?.focus({ preventScroll: true }),
        );
      }}
      onClick={() => choose(index)}
    >
      <span className="relative block h-[91px] w-full overflow-hidden rounded-lg">
        <svg aria-hidden="true" className="size-full">
          <image
            href={image.src}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid slice"
          />
        </svg>
        <span className="absolute inset-0 bg-linear-to-t from-[var(--color-btn-drop)] to-65% to-transparent" />
        <span className="absolute bottom-1 left-2 font-medium text-base text-on-brand tabular-nums tracking-tight">
          {String(index + 1).padStart(2, "0")}
        </span>
      </span>
      <span className="w-full truncate rounded-md bg-card px-2 py-1 text-left font-semibold text-[9px] leading-3">
        {image.caption ?? image.alt}
      </span>
    </motion.button>
  );
}
export default function PrismReel({
  images,
  className,
  initialIndex = 2,
  onSelection,
  ...props
}: PrismReelProps) {
  const reduced = useReducedMotion();
  const last = Math.max(0, images.length - 1);
  const clamp = (n: number) => Math.max(0, Math.min(last, n));
  const [index, set] = useState(() => clamp(Math.round(initialIndex)));
  const stage = useRef<HTMLFieldSetElement>(null);
  const drag = useRef({
    active: false,
    moved: false,
    pos: 0,
    time: 0,
    velocity: 0,
    x: 0,
  });
  const target = useMotionValue(index);
  const spring = useSpring(target, { ...SPRING_DEFAULT, duration: 0.38 });
  const position = reduced ? target : spring;
  const selected = Math.min(index, last);
  const choose = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(last, Math.round(n)));
      target.set(next);
      if (next === selected) {
        return;
      }
      set(next);
      onSelection?.(next);
    },
    [last, selected, target, onSelection],
  );
  useEffect(() => {
    if (index > last) {
      set(last);
      target.set(last);
    }
  }, [index, last, target]);
  const wheel = useRef(0);
  useEffect(() => {
    const el = stage.current;
    if (!el) {
      return;
    }
    function scroll(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) {
        return;
      }
      const delta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (
        !delta ||
        (!selected && delta < 0) ||
        (selected === last && delta > 0)
      ) {
        return;
      }
      e.preventDefault();
      if (e.timeStamp - wheel.current < 145) {
        return;
      }
      wheel.current = e.timeStamp;
      choose(selected + Math.sign(delta));
    }
    el.addEventListener("wheel", scroll, { passive: false });
    return () => el.removeEventListener("wheel", scroll);
  }, [selected, last, choose]);
  const arrow =
    "focus-ring state-transition absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card text-foreground opacity-0 shadow-md outline-none group-focus-within:opacity-100 group-hover:opacity-100 disabled:invisible [@media(hover:none)]:opacity-100";
  if (!images.length) {
    return null;
  }
  return (
    <div
      {...props}
      className={cn(
        "group @container relative grid w-full max-w-3xl select-none place-items-center overflow-hidden rounded-3xl bg-muted/60",
        className,
      )}
    >
      <fieldset
        ref={stage}
        aria-label="Photographs"
        className="relative grid h-[clamp(18rem,65cqi,35.5rem)] w-full cursor-grab touch-pan-y place-items-center overflow-hidden active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) {
            return;
          }
          const d = drag.current;
          Object.assign(d, {
            active: true,
            moved: false,
            pos: position.get(),
            time: e.timeStamp,
            velocity: 0,
            x: e.clientX,
          });
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!(d.active && e.isPrimary && e.buttons)) {
            return;
          }
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) < 4) {
            return;
          }
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const delta = -dx / Math.min(190, e.currentTarget.clientWidth * 0.29);
          d.velocity =
            0.4 * d.velocity +
            (0.6 * delta) / Math.max(8, e.timeStamp - d.time);
          d.pos = clamp(d.pos + delta);
          d.x = e.clientX;
          d.time = e.timeStamp;
          target.set(d.pos);
          spring.jump(d.pos);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!(d.active && e.isPrimary)) {
            return;
          }
          d.active = false;
          if (d.moved) {
            choose(
              d.pos +
                (reduced || e.timeStamp - d.time > 80
                  ? 0
                  : Math.min(4, Math.max(-4, d.velocity * 150))),
            );
          }
        }}
        onPointerCancel={() => {
          drag.current.active = false;
          choose(selected);
        }}
        onPointerLeave={() => {
          if (!drag.current.moved) {
            drag.current.active = false;
          }
        }}
      >
        <div className="perspective-[900px] pointer-events-none absolute top-1/2 left-1/2 h-[280px] w-[380px] -translate-x-1/2 -translate-y-1/2 @sm:[transform:scale(1)] @xl:[transform:scale(1.2)] [transform:scale(.8)]">
          <div className="transform-3d pointer-events-auto absolute top-1/2 left-1/2 [transform:scale(1.5)_rotateX(-6deg)]">
            {images.map((image, i) => (
              <Slide
                key={image.src}
                image={image}
                index={i}
                position={position}
                selected={i === selected}
                choose={choose}
              />
            ))}
          </div>
        </div>
      </fieldset>
      {[-1, 1].map((dir) => (
        <button
          key={dir}
          type="button"
          disabled={selected + dir < 0 || selected + dir > last}
          aria-label={dir < 0 ? "Previous image" : "Next image"}
          className={cn(arrow, dir < 0 ? "left-3" : "right-3")}
          onClick={() => choose(selected + dir)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className={cn("size-4", dir < 0 && "rotate-180")}
          >
            <path
              d="M6 3l5 5-5 5"
              stroke="currentColor"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
