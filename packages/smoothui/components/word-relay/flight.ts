"use client";

import {
  type AnimationPlaybackControls,
  animate,
  useMotionValue,
  useSpring,
} from "motion/react";
import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { EASE_OUT } from "../../lib/animation";

type RelayPhase = "idle" | "drag" | "return" | "flight" | "landed";
interface Vector {
  x: number;
  y: number;
}
interface Hold {
  id: number;
  last: number;
  moved: boolean;
  offset: Vector;
  origin: Vector;
}

const ZERO = { x: 0, y: 0 };
const SLOP = 4;
const ABSORB_TIME = 0.27;
const HIT_HOLD = 660;
const center = (rect: DOMRect) => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});

export function useWordFlight(
  source: RefObject<HTMLSpanElement | null>,
  destination: RefObject<HTMLSpanElement | null>,
  reduced: boolean,
  onLand?: () => void,
) {
  const [phase, setPhase] = useState<RelayPhase>("idle");
  const [returnPulse, setReturnPulse] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const width = useMotionValue(1);
  const height = useMotionValue(1);
  const skew = useMotionValue(0);
  const alpha = useMotionValue(1);
  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const vx = useSpring(rawX, { damping: 24, stiffness: 550 });
  const vy = useSpring(rawY, { damping: 24, stiffness: 550 });
  const restTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soften = () => {
    rawX.set(0);
    rawY.set(0);
  };
  const relax = () => {
    soften();
    pullX.set(0);
    pullY.set(0);
  };
  const hold = useRef<Hold | null>(null);
  const activity = useRef<RelayPhase>("idle");
  const skipClick = useRef(false);
  const runner = useRef<AnimationPlaybackControls | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = phase === "flight" || phase === "landed";

  useEffect(
    () => () => {
      runner.current?.stop();
      if (restTimer.current !== null) {
        clearTimeout(restTimer.current);
      }
      if (holdTimer.current !== null) {
        clearTimeout(holdTimer.current);
      }
    },
    [],
  );

  const setActivity = (next: RelayPhase) => {
    activity.current = next;
    setPhase(next);
  };
  const measure = () => {
    const from = source.current?.getBoundingClientRect();
    const to = destination.current?.getBoundingClientRect();
    if (!(from && to)) {
      return null;
    }
    const a = center(from);
    const b = center(to);
    return {
      radius: Math.max(19, from.height * 0.74),
      vector: { x: b.x - a.x, y: b.y - a.y },
    };
  };
  const write = (p: Vector, sx = 1, sy = 1, tilt = 0, opacity = 1) => {
    x.set(p.x);
    y.set(p.y);
    width.set(sx);
    height.set(sy);
    skew.set(tilt);
    alpha.set(opacity);
  };
  const pose = () => ({ x: x.get(), y: y.get() });
  const reset = () => {
    write(ZERO);
    setReturnPulse(false);
    setActivity("idle");
  };

  const land = () => {
    alpha.set(0);
    setReturnPulse(false);
    setActivity("landed");
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      if (reduced) {
        reset();
        return;
      }
      write(ZERO, 0.96, 0.96, 0, 0);
      runner.current = animate(0, 1, {
        duration: 0.17,
        ease: EASE_OUT,
        onComplete: reset,
        onUpdate: (value) =>
          write(ZERO, 0.96 + value * 0.04, 0.96 + value * 0.04, 0, value),
      });
    }, HIT_HOLD);
    onLand?.();
  };

  const send = () => {
    if (activity.current === "flight" || activity.current === "landed") {
      return;
    }
    const target = measure();
    if (!target) {
      return;
    }
    runner.current?.stop();
    setActivity("flight");
    if (reduced) {
      land();
      return;
    }
    const from = pose();
    const dx = target.vector.x - from.x;
    const dy = target.vector.y - from.y;
    const direction = Math.sign(dx);
    runner.current = animate(0, 1, {
      duration: ABSORB_TIME,
      ease: [0.42, 0, 0.64, 1],
      onComplete: land,
      onUpdate: (t) => {
        const stretch = Math.sin(Math.PI * Math.min(1, t / 0.84));
        const dissolve = Math.max(0, (t - 0.67) / 0.33);
        const point = {
          x: from.x + dx * t,
          y: from.y + dy * t - Math.sin(Math.PI * t) * 4,
        };
        write(
          point,
          1 + 0.17 * stretch - 0.31 * dissolve,
          1 - 0.39 * dissolve,
          direction * -6 * stretch,
          1 - dissolve,
        );
      },
    });
  };

  const release = (animateDestination: boolean) => {
    runner.current?.stop();
    setReturnPulse(false);
    if (reduced) {
      reset();
      return;
    }
    setActivity("return");
    const from = pose();
    let returning = false;
    runner.current = animate(0, 1, {
      damping: 20,
      onComplete: reset,
      onUpdate: (value) => {
        if (animateDestination && !returning && value > 0) {
          returning = true;
          setReturnPulse(true);
        }
        const t = 1 - value;
        const feedback =
          Math.sin(Math.PI * Math.min(1, Math.max(0, value))) * 0.14;
        write(
          { x: from.x * t, y: from.y * t },
          1 + feedback,
          1,
          Math.min(8, Math.max(-8, from.x * t * 0.05)),
        );
      },
      stiffness: 265,
      type: "spring",
    });
  };

  const isNear = (point: Vector) => {
    const measured = measure();
    return Boolean(
      measured &&
      Math.hypot(point.x - measured.vector.x, point.y - measured.vector.y) <=
        measured.radius,
    );
  };

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0 || busy) {
      return;
    }
    skipClick.current = false;
    runner.current?.stop();
    relax();
    setReturnPulse(false);
    hold.current = {
      id: event.pointerId,
      last: event.timeStamp,
      moved: false,
      offset: pose(),
      origin: { x: event.clientX, y: event.clientY },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setActivity("drag");
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = hold.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    const dx = event.clientX - drag.origin.x;
    const dy = event.clientY - drag.origin.y;
    drag.moved ||= Math.hypot(dx, dy) >= SLOP;
    if (!drag.moved) {
      return;
    }
    // A little diagonal give keeps the word tugging against the headline.
    const next = {
      x: drag.offset.x + 0.8 * dx + dy * 0.24,
      y: drag.offset.y + 0.265 * dx + dy * 0.685,
    };
    const previous = pose();
    const elapsed = Math.max(8, event.timeStamp - drag.last);
    drag.last = event.timeStamp;
    if (!reduced) {
      const bound = (speed: number) => Math.min(1, Math.max(-1, speed / 1.05));
      pullX.set(Math.tanh(dx / 80));
      pullY.set(Math.tanh(dy / 80));
      rawX.set(bound((next.x - previous.x) / elapsed));
      rawY.set(bound((next.y - previous.y) / elapsed));
      if (restTimer.current !== null) {
        clearTimeout(restTimer.current);
      }
      restTimer.current = setTimeout(soften, 80);
    }
    write(next);
  };

  const up = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = hold.current;
    if (drag?.id !== event.pointerId) {
      return;
    }
    hold.current = null;
    relax();
    if (!drag.moved) {
      setActivity("idle");
      return;
    }
    skipClick.current = true;
    if (isNear(pose())) {
      send();
    } else {
      release(true);
    }
  };

  const cancel = () => {
    if (hold.current) {
      hold.current = null;
      skipClick.current = true;
      relax();
      release(false);
    }
  };
  const activate = (detail: number) => {
    if (detail > 0 && skipClick.current) {
      skipClick.current = false;
      return;
    }
    send();
  };

  return {
    activate,
    alpha,
    busy,
    cancel,
    down,
    height,
    move,
    phase,
    pullX,
    pullY,
    returnPulse,
    skew,
    up,
    vx,
    vy,
    width,
    x,
    y,
  };
}
