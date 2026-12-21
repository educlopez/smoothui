import { DURATION, EASE_IN_OUT } from "@repo/smoothui/lib/animation";
import { animate, useReducedMotion } from "motion/react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export interface Aim {
  x: number;
  y: number;
}

export const CENTER = { x: 0, y: 0 };
const TURN = { duration: DURATION.complex, ease: EASE_IN_OUT } as const;
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(update: () => void) {
  const query = matchMedia(REDUCED_QUERY);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

const clamp = (value: number) => Math.min(1, Math.max(-1, value));
export function normalizeAim(x: number, y: number): Aim {
  const boundedX = clamp(x);
  const boundedY = clamp(y);
  const magnitude = Math.max(1, Math.hypot(boundedX, boundedY));
  return { x: boundedX / magnitude, y: boundedY / magnitude };
}

function springStep(
  position: number,
  velocity: number,
  goal: number,
  dt: number,
  settle: number,
) {
  const rate = 4.3 / settle;
  const offset = position - goal;
  const carry = velocity + rate * offset;
  const decay = Math.exp(-rate * dt);
  const next = goal + (offset + carry * dt) * decay;
  const speed = (velocity - rate * carry * dt) * decay;
  return Math.abs(next - goal) < 0.002 && Math.abs(speed) < 0.02
    ? { position: goal, velocity: 0 }
    : { position: next, velocity: speed };
}

export function useMascotPose(
  small: boolean,
  active: boolean,
  sharedAim?: Aim,
) {
  const initialReduced = useReducedMotion();
  const reduced = useSyncExternalStore(
    subscribeToMotionPreference,
    () => matchMedia(REDUCED_QUERY).matches,
    () => initialReduced,
  );
  const previous = useRef(small ? 0 : 1);
  const [turn, setTurn] = useState(previous.current);
  const target = useRef(CENTER);
  const current = useRef({ eyes: CENTER, head: CENTER });
  const [aim, setAim] = useState(current.current);
  const frame = useRef(0);
  const velocity = useRef({ eyes: CENTER, head: CENTER });

  useEffect(() => {
    const next = Number(!small || active);
    if (reduced || previous.current === next) {
      previous.current = next;
      setTurn(next);
      return;
    }
    const playback = animate(previous.current, next, {
      ...TURN,
      onUpdate: (value) => {
        previous.current = value;
        setTurn(value);
      },
    });
    return () => playback.stop();
  }, [active, reduced, small]);

  useEffect(() => {
    if (reduced) {
      target.current = CENTER;
      current.current = { eyes: CENTER, head: CENTER };
      setAim(current.current);
    }
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [reduced]);

  const wake = useCallback(() => {
    if (frame.current || reduced) {
      return;
    }
    let previousTime = 0;
    function tick(now: number) {
      frame.current = 0;
      const dt = previousTime ? Math.min(45, now - previousTime) : 16;
      previousTime = now;
      const { x, y } = target.current;
      const { head, eyes } = current.current;
      const speed = velocity.current;
      const ex = springStep(eyes.x, speed.eyes.x, x, dt / 1000, 0.15);
      const ey = springStep(eyes.y, speed.eyes.y, y, dt / 1000, 0.15);
      const hx = springStep(head.x, speed.head.x, x, dt / 1000, 0.21);
      const hy = springStep(head.y, speed.head.y, y, dt / 1000, 0.21);
      const next = {
        eyes: { x: ex.position, y: ey.position },
        head: { x: hx.position, y: hy.position },
      };
      velocity.current = {
        eyes: { x: ex.velocity, y: ey.velocity },
        head: { x: hx.velocity, y: hy.velocity },
      };
      current.current = next;
      setAim(next);
      if (
        next.head.x !== x ||
        next.head.y !== y ||
        next.eyes.x !== x ||
        next.eyes.y !== y
      ) {
        frame.current = requestAnimationFrame(tick);
      }
    }
    frame.current = requestAnimationFrame(tick);
  }, [reduced]);

  useEffect(() => {
    if (sharedAim) {
      target.current = sharedAim;
      wake();
    }
  }, [sharedAim, wake]);

  return {
    aim: reduced ? { eyes: CENTER, head: CENTER } : aim,
    move(event: PointerEvent<HTMLElement>) {
      if (
        event.pointerType === "touch" ||
        !matchMedia("(hover: hover) and (pointer: fine)").matches
      ) {
        return;
      }
      const { x, y, width, height } =
        event.currentTarget.getBoundingClientRect();
      target.current = normalizeAim(
        (2 * (event.clientX - x)) / width - 1,
        (2 * (event.clientY - y)) / height - 1,
      );
      wake();
    },
    reset() {
      target.current = CENTER;
      wake();
    },
    turn: reduced ? Number(!small || active) : turn,
  };
}
