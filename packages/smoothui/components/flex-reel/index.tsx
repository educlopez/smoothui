"use client";
import { cn } from "@repo/smoothui-utils";
import gsap from "gsap";
import { useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { DURATION } from "../../lib/animation";

export type FlexReelProps = ComponentPropsWithRef<"div"> & {
  images: readonly { src: string; alt: string }[];
  onSelection?: (index: number) => void;
};
const wrap = (n: number, count: number) => ((n % count) + count) % count;
const RED = "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0";
const GREEN = "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0";
const BLUE = "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0";

/**
 * The colour fringes of the strip's lens, one filter per side and
 * strength: the card blurs sideways and its red and blue split apart, red
 * toward the rim and blue toward the middle, the way a cheap lens does.
 */
function LensFilters({ id }: { id: string }) {
  const levels = Array.from({ length: 4 }, (_, i) => i + 1);
  return (
    <svg aria-hidden="true" className="absolute size-0" focusable="false">
      <defs>
        {(["left", "right"] as const).flatMap((side) =>
          levels.map((level) => {
            const shift = (side === "right" ? 1 : -1) * level * 1.3;
            return (
              <filter
                colorInterpolationFilters="sRGB"
                height="110%"
                id={`${id}-${side}-${level}`}
                key={`${side}-${level}`}
                width="130%"
                x="-15%"
                y="-5%"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  result="soft"
                  stdDeviation={`${level * 0.55} 0`}
                />
                <feColorMatrix in="soft" result="red" values={RED} />
                <feOffset dx={shift} in="red" result="redShift" />
                <feColorMatrix in="soft" result="green" values={GREEN} />
                <feColorMatrix in="soft" result="blue" values={BLUE} />
                <feOffset dx={-shift} in="blue" result="blueShift" />
                <feBlend in="redShift" in2="green" mode="screen" result="rg" />
                <feBlend in="rg" in2="blueShift" mode="screen" />
              </filter>
            );
          })
        )}
      </defs>
    </svg>
  );
}

export function edgeLens(position: number) {
  const flat = 0.55;
  const t = Math.max(0, (Math.min(1, Math.abs(position)) - flat) / (1 - flat));
  const amount = t * t;
  return {
    level: Math.round(4 * amount),
    scale: 1 + 0.2 * amount,
    turn: -Math.sign(position) * 32 * amount,
  };
}
const poses = [-3, 2, -1.7, 3.2, -2.5, 1.8];

export default function FlexReel({
  images,
  className,
  onSelection,
  ...props
}: FlexReelProps) {
  const n = images.length,
    id = useId(),
    mid = Math.floor(n / 2);
  const total = n < 2 ? n : Math.ceil(5 / n) * n;
  const [selected, setSelected] = useState(mid);
  const active = n ? wrap(selected, n) : 0;
  const reduced = useReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const state = useRef({
    moved: false,
    pointer: -1,
    position: mid,
    stamp: 0,
    start: 0,
    step: 1,
    target: mid,
    velocity: 0,
    x: 0,
  });
  const moved = state.current;
  const repaint = useRef<() => void>(() => undefined);
  const wheel = useRef(0);
  useEffect(() => {
    const root = strip.current;
    if (!(root && n)) {
      return;
    }
    const cards = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button")
    );
    const faces = cards.map((card) => card.firstElementChild as HTMLElement);
    const inner = faces.map((face) => face.firstElementChild);
    let width = 0;
    const paint = () => {
      if (!width) {
        return;
      }
      for (const [i, card] of cards.entries()) {
        const units = wrap(i - moved.position + total / 2, total) - total / 2;
        const x = units * moved.step;
        const lens = edgeLens(reduced ? 0 : (2 * x) / width);
        const face = faces[i];
        card.style.transform = `translate3d(calc(-50% + ${x}px),-50%,0)`;
        card.style.visibility =
          Math.abs(x) > width * 0.5 + moved.step * 0.7 ? "hidden" : "visible";
        face.style.transform =
          lens.scale === 1
            ? "none"
            : `perspective(700px) rotateY(${lens.turn}deg) scaleX(${lens.scale})`;
        face.style.filter = lens.level
          ? `url(#${id}-${x < 0 ? "left" : "right"}-${lens.level})`
          : "none";
      }
    };
    const measure = () => {
      width = root.clientWidth;
      moved.step = cards[0].offsetWidth + Math.min(12, width * 0.025);
      paint();
    };
    repaint.current = paint;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    function scroll(event: WheelEvent) {
      if (
        n < 2 ||
        Math.abs(event.deltaX) <= Math.abs(event.deltaY) ||
        event.ctrlKey
      ) {
        return;
      }
      event.preventDefault();
      gsap.killTweensOf(moved);
      moved.position += event.deltaX / moved.step;
      if (!reduced) {
        paint();
      }
      clearTimeout(wheel.current);
      wheel.current = window.setTimeout(
        () => settle.current(Math.round(moved.position)),
        110
      );
    }
    root.addEventListener("wheel", scroll, { passive: false });
    return () => {
      clearTimeout(wheel.current);
      observer.disconnect();
      root.removeEventListener("wheel", scroll);
      gsap.killTweensOf(moved);
      gsap.killTweensOf(inner);
    };
  }, [id, n, total, reduced, moved]);
  const settle = useRef<(i: number) => void>(() => undefined);
  function choose(next: number) {
    if (!n) {
      return;
    }
    clearTimeout(wheel.current);
    moved.target = next;
    setSelected(next);
    if (wrap(next, n) !== active) {
      onSelection?.(wrap(next, n));
    }
    if (reduced) {
      moved.position = next;
      repaint.current();
      return;
    }
    gsap.to(moved, {
      duration: DURATION.complex,
      ease: "power3.out",
      onUpdate: () => repaint.current(),
      overwrite: true,
      position: next,
    });
  }
  useEffect(() => {
    settle.current = choose;
  });
  function lift(pressed: boolean) {
    if (reduced || !strip.current) {
      return;
    }
    const cards = strip.current.querySelectorAll("[data-photo]");
    const offset = (i: number) => (pressed ? poses[i % poses.length] : 0);
    gsap.to(cards, {
      duration: DURATION.default,
      ease: "power2.out",
      overwrite: true,
      rotation: offset,
      scale: pressed ? 0.95 : 1,
      stagger: { each: 0.012, from: "center" },
      xPercent: offset,
      yPercent: offset,
    });
  }
  return (
    <div {...props} className={cn("relative w-full max-w-4xl", className)}>
      <LensFilters id={id} />
      <div
        ref={strip}
        className="@container relative aspect-[2.24] w-full touch-pan-y select-none overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]"
        onPointerDownCapture={(e) => {
          if (n < 2 || !e.isPrimary || e.button !== 0) {
            return;
          }
          clearTimeout(wheel.current);
          gsap.killTweensOf(moved);
          Object.assign(moved, {
            moved: false,
            pointer: e.pointerId,
            stamp: e.timeStamp,
            start: moved.position,
            velocity: 0,
            x: e.clientX,
          });
          if (e.target instanceof HTMLElement) {
            e.target.setPointerCapture(e.pointerId);
          }
          lift(true);
        }}
        onPointerMoveCapture={(e) => {
          if (moved.pointer !== e.pointerId) {
            return;
          }
          const dx = moved.x - e.clientX;
          if (Math.abs(dx) > 5) {
            moved.moved = true;
          }
          if (!moved.moved) {
            return;
          }
          const next = moved.start + dx / moved.step;
          moved.velocity =
            0.4 * moved.velocity +
            (0.6 * (next - moved.position)) /
              Math.max(8, e.timeStamp - moved.stamp);
          moved.position = next;
          moved.stamp = e.timeStamp;
          if (!reduced) {
            repaint.current();
          }
        }}
        onLostPointerCapture={(e) => {
          if (moved.pointer !== e.pointerId) {
            return;
          }
          moved.pointer = -1;
          lift(false);
          const speed = e.timeStamp - moved.stamp > 90 ? 0 : moved.velocity;
          if (moved.moved) {
            choose(
              Math.round(
                moved.position + Math.max(-1.3, Math.min(1.3, speed * 105))
              )
            );
          } else {
            choose(moved.target);
          }
        }}
      >
        {Array.from({ length: total }, (_, i) => ({
          index: i,
          photo: images[i % n],
        })).map(({ photo, index }) => {
          const current = wrap(selected, total) === index;
          return (
            <button
              type="button"
              aria-label={photo.alt}
              key={`${photo.src}-${index}`}
              aria-pressed={current}
              tabIndex={current ? 0 : -1}
              className="focus-ring absolute top-1/2 left-1/2 aspect-[1.65] @md:w-[42%] w-[56%] cursor-grab rounded-xl outline-none active:cursor-grabbing"
              style={{
                transform: "translate(-50%,-50%)",
                visibility: "hidden",
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = selected + (e.key === "ArrowRight" ? 1 : -1);
                  choose(next);
                  strip.current
                    ?.querySelectorAll("button")
                    [wrap(next, total)]?.focus({ preventScroll: true });
                }
              }}
              onClick={(e) => {
                if (e.detail && moved.moved) {
                  return;
                }
                const delta =
                  wrap(index - selected + total / 2, total) - total / 2;
                choose(selected + (delta || 1));
              }}
            >
              <span className="pointer-events-none block size-full">
                <span
                  data-photo=""
                  className="block size-full overflow-hidden rounded-xl bg-muted"
                >
                  <img
                    src={photo.src}
                    alt=""
                    draggable={false}
                    className="size-full object-cover"
                  />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center">
        {images.map((photo, i) => (
          <button
            type="button"
            key={photo.src}
            aria-label={`Show ${photo.alt}`}
            aria-pressed={i === active}
            onClick={() => choose(selected + wrap(i - active + mid, n) - mid)}
            className="focus-ring grid size-10 place-items-center rounded-full outline-none"
          >
            <span
              className={cn(
                "size-1.5 rounded-full bg-foreground/30",
                i === active && "bg-foreground"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
