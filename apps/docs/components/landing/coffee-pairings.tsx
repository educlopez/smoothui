"use client";

import { EASE_OUT } from "@repo/smoothui/lib/animation";
import { AnimatePresence, motion, useInView } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { DRINK_GROUPS } from "./coffee-wordmarks";

const GROUP_INTERVAL_MS = 3200;
const SLOT_STAGGER = 0.065;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const prefersReducedMotion = () =>
  window.matchMedia(REDUCED_MOTION_QUERY).matches;
const serverMotionPreference = () => false;
function observeMotionPreference(listener: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

type Drink = (typeof DRINK_GROUPS)[number][number];

function CoffeeMark({ facet, mark }: Drink) {
  const id = useId();

  return (
    <svg
      aria-hidden="true"
      className="size-7 shrink-0 sm:size-8"
      viewBox="0 0 24 24"
    >
      <defs>
        <clipPath id={id}>
          <path clipRule="evenodd" d={mark} />
        </clipPath>
      </defs>
      <path className="fill-smooth-900" d={mark} fillRule="evenodd" />
      <path className="fill-smooth-600" clipPath={`url(#${id})`} d={facet} />
    </svg>
  );
}

function DrinkWordmark({ drink }: { drink: Drink }) {
  return (
    <>
      <CoffeeMark {...drink} />
      <span
        className={`text-balance font-allo-display text-base leading-none md:text-lg ${drink.wordmark}`}
      >
        {drink.name}
      </span>
    </>
  );
}

export function CoffeePairings() {
  const scope = useRef<HTMLDivElement>(null);
  const inView = useInView(scope, { amount: 0.5 });
  const reduce = useSyncExternalStore(
    observeMotionPreference,
    prefersReducedMotion,
    serverMotionPreference
  );
  const [group, setGroup] = useState(0);

  useEffect(() => {
    if (!inView || reduce) {
      return;
    }

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        setGroup((current) => (current + 1) % DRINK_GROUPS.length);
      }
    }, GROUP_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [inView, reduce]);

  return (
    <div
      className="mt-9 w-full max-w-3xl md:mt-11"
      data-coffee-pairings=""
      ref={scope}
    >
      <p className="mb-3 text-muted-foreground text-sm">Pairs well with</p>
      <ul
        aria-label="Drink pairings"
        className={
          reduce
            ? "grid grid-cols-2 gap-x-3 gap-y-3 text-foreground/75 sm:grid-cols-4"
            : "sr-only"
        }
      >
        {DRINK_GROUPS.flat().map((drink) => (
          <li
            className="flex min-w-0 items-center justify-center gap-2 text-left"
            key={drink.name}
          >
            {reduce ? <DrinkWordmark drink={drink} /> : drink.name}
          </li>
        ))}
      </ul>
      {reduce ? null : (
        <div
          aria-hidden="true"
          className="grid h-24 w-full grid-cols-2 gap-x-3 gap-y-1 text-foreground/75 sm:h-12 sm:grid-cols-4"
          data-drink-group={group}
        >
          {DRINK_GROUPS[0].map((slot, index) => {
            const drink = DRINK_GROUPS[group]?.[index] ?? slot;
            const delay = index * SLOT_STAGGER;

            return (
              <span
                className="relative min-w-0 overflow-hidden"
                data-drink-slot=""
                key={slot.name}
              >
                <AnimatePresence initial={false} mode="sync">
                  <motion.span
                    animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                    className="absolute inset-0 flex items-center justify-center gap-2 text-left"
                    exit={{ filter: "blur(5px)", opacity: 0, y: -10 }}
                    initial={{ filter: "blur(5px)", opacity: 0, y: 10 }}
                    key={drink.name}
                    transition={{ delay, duration: 0.28, ease: EASE_OUT }}
                  >
                    <DrinkWordmark drink={drink} />
                  </motion.span>
                </AnimatePresence>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
