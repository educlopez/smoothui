"use client";
import { EASE_IN_OUT } from "@repo/smoothui/lib/animation";
import { animate, useInView, useReducedMotion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { COFFEE_OUTFITS } from "./costumes";
import styles from "./floating-coffees.module.css";
import { MATERIALS } from "./materials";
import { cameraPose } from "./pose";

const CoffeeModel = lazy(async () => ({
  default: (await import("./holiday-costumes")).HolidayMark,
}));

function Coffee({
  outfit,
  angle,
  delay,
}: {
  outfit: (typeof COFFEE_OUTFITS)[number]["id"];
  angle: number;
  delay: number;
}) {
  const [eyeOpen, setEyeOpen] = useState(1);
  const [unavailable, setUnavailable] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || unavailable) {
      return;
    }
    const blink = animate(1, [1, 0.08, 1], {
      delay,
      duration: 0.19,
      ease: EASE_IN_OUT,
      onUpdate: setEyeOpen,
      repeat: Number.POSITIVE_INFINITY,
      repeatDelay: 4.7,
    });
    return () => blink.stop();
  }, [delay, reduced, unavailable]);
  if (unavailable) {
    return null;
  }
  return (
    <CoffeeModel
      material={MATERIALS[0]}
      outfit={outfit}
      pose={cameraPose({ x: 0, y: 0 }, 1, angle)}
      eyeOpen={reduced ? 1 : eyeOpen}
      turn={1}
      gazeX={0}
      gazeY={0}
      small={false}
      onUnavailable={setUnavailable}
    />
  );
}

export function FloatingCoffee({
  outfit,
  angle = 16,
  className,
}: {
  outfit: (typeof COFFEE_OUTFITS)[number]["id"];
  angle?: number;
  className: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const visible = useInView(stage, { margin: "120px" });
  return (
    <div
      ref={stage}
      className={className}
      aria-hidden="true"
      data-coffee={outfit}
    >
      {visible && (
        <Suspense fallback={null}>
          <div className={styles.single}>
            <Coffee outfit={outfit} angle={angle} delay={1.6} />
          </div>
        </Suspense>
      )}
    </div>
  );
}

export function FloatingCoffees() {
  const stage = useRef<HTMLDivElement>(null);
  const visible = useInView(stage, { margin: "120px" });
  return (
    <div ref={stage} aria-hidden="true" className={styles.flock}>
      {visible && (
        <Suspense fallback={null}>
          <div>
            <Coffee outfit="espresso" angle={16} delay={2.2} />
          </div>
          <div>
            <Coffee outfit="frappuccino" angle={-12} delay={1.3} />
          </div>
          <div>
            <Coffee outfit="caramel" angle={-20} delay={3.7} />
          </div>
        </Suspense>
      )}
    </div>
  );
}
