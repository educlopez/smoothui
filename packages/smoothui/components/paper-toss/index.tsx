"use client";

import { cn } from "@repo/smoothui-utils";
import { FileImage, Trash2 } from "lucide-react";
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

const WIDTH = 272;
const START = { x: 136, y: 233 };
const MOUTH = { radius: 34, x: 136, y: 101 };
const GRAVITY = 1120;
const CATCH_Y = MOUTH.y - 7;
const CATCH_RADIUS = MOUTH.radius - 9;
const FLOOR = 270;
const SURFACE_CENTER = 21;
const FACETS = [
  "18,6 25,8 22,14",
  "25,8 30,10 22,14",
  "30,10 35,16 28,17",
  "30,10 28,17 22,14",
  "35,16 37,23 28,17",
  "37,23 33,29 29,24",
  "37,23 29,24 28,17",
  "33,29 27,32 29,24",
  "27,32 18,34 20,27",
  "27,32 20,27 29,24",
  "18,34 11,31 15,25",
  "18,34 15,25 20,27",
  "11,31 7,26 15,25",
  "7,26 6,20 13,19",
  "7,26 13,19 15,25",
  "6,20 10,13 13,19",
  "10,13 18,6 16,13",
  "10,13 16,13 13,19",
  "18,6 22,14 16,13",
  "16,13 22,14 20,21",
  "16,13 20,21 13,19",
  "13,19 20,21 15,25",
  "15,25 20,21 20,27",
  "20,27 20,21 29,24",
  "20,21 22,14 28,17",
  "20,21 28,17 29,24",
] as const;
const SKINS = [
  "fill-card",
  "fill-card",
  "fill-primary",
  "fill-card",
  "fill-muted",
  "fill-primary",
  "fill-card",
  "fill-muted",
  "fill-muted",
  "fill-primary",
  "fill-card",
  "fill-muted",
  "fill-primary",
  "fill-card",
  "fill-primary",
  "fill-muted",
  "fill-primary",
  "fill-card",
  "fill-card",
  "fill-muted",
  "fill-primary",
  "fill-muted",
  "fill-card",
  "fill-card",
  "fill-primary",
  "fill-muted",
] as const;

export interface PaperTossProps {
  className?: string;
  fileName: string;
  onDiscard?: () => void;
  onUndo?: () => void;
}

interface Sample {
  time: number;
  x: number;
  y: number;
}

interface Grab {
  id: number;
  moved: boolean;
  samples: Sample[];
  shiftX: number;
  shiftY: number;
}

function readVelocity(samples: Sample[], time: number) {
  const latest = samples.at(-1);
  if (!latest || time - latest.time > 90) {
    return { x: 0, y: 0 };
  }
  const first = samples.find(
    (sample) => time - sample.time <= 105 && latest.time - sample.time >= 15,
  );
  if (!first) {
    return { x: 0, y: 0 };
  }
  const dt = (time - first.time) / 1000;
  const x = (latest.x - first.x) / dt;
  const y = (latest.y - first.y) / dt;
  const scale = Math.min(1, 770 / Math.max(1, Math.hypot(x, y)));
  return { x: x * scale, y: y * scale };
}

function PaperCrease({
  fold,
  shape,
  tint,
}: {
  fold: MotionValue<number>;
  shape: string;
  tint: string | undefined;
}) {
  const points = useTransform(fold, (amount) =>
    shape
      .split(" ")
      .map((pair) => {
        const [x = SURFACE_CENTER, y = SURFACE_CENTER] = pair
          .split(",")
          .map(Number);
        const dx = x - SURFACE_CENTER,
          dy = y - SURFACE_CENTER;
        const edge = Math.max(Math.abs(dx), Math.abs(dy));
        const flat = edge > 9 ? 18 / edge : 1;
        const scale = flat + (1 - flat) * amount;
        return `${SURFACE_CENTER + dx * scale},${SURFACE_CENTER + dy * scale}`;
      })
      .join(" "),
  );
  return (
    <motion.polygon
      className={cn("stroke-foreground/10", tint)}
      points={points}
      strokeWidth=".38"
    />
  );
}

export default function PaperToss({
  fileName,
  className,
  onDiscard,
  onUndo,
}: PaperTossProps) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const fold = useMotionValue(0);
  const spin = useMotionValue(0);
  const paperOpacity = useTransform(fold, [0, 0.45, 0.82], [1, 0.5, 0]);
  const ballOpacity = useTransform(fold, [0.12, 0.52, 1], [0, 0.65, 1]);
  const ballScale = useTransform(fold, [0, 1], [1.12, 0.84]);
  const paperScale = useTransform(fold, [0, 1], [1, 0.52]);
  const stage = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLButtonElement>(null);
  const grab = useRef<Grab | null>(null);
  const frame = useRef(0);
  const ignoreClick = useRef(false);
  const needsFocus = useRef(false);
  const [phase, setPhase] = useState<
    "ready" | "held" | "flying" | "sinking" | "deleted"
  >("ready");
  const [misses, setMisses] = useState(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const attachFile = useCallback((node: HTMLButtonElement | null) => {
    file.current = node;
    if (node && needsFocus.current) {
      node.focus();
      needsFocus.current = false;
    }
  }, []);

  const attachUndo = useCallback((node: HTMLButtonElement | null) => {
    if (node && needsFocus.current) {
      node.focus();
      needsFocus.current = false;
    }
  }, []);

  function pose(px: number, py: number, amount: number, turn: number) {
    x.set(px - START.x);
    y.set(py - START.y);
    fold.set(amount);
    spin.set(turn);
  }

  function reset() {
    cancelAnimationFrame(frame.current);
    pose(START.x, START.y, 0, 0);
    setPhase("ready");
  }

  function discard() {
    setPhase("deleted");
    onDiscard?.();
  }

  function runFor(
    duration: number,
    update: (progress: number) => void,
    complete: () => void,
  ) {
    const start = performance.now();
    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      update(t);
      if (t === 1) {
        complete();
      } else {
        frame.current = requestAnimationFrame(tick);
      }
    }
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(tick);
  }

  function land(px: number, py: number) {
    const startSpin = spin.get();
    setPhase("sinking");
    if (reduced) {
      discard();
      return;
    }
    runFor(
      175,
      (t) =>
        pose(
          px + (MOUTH.x - px) * t,
          py + (MOUTH.y + 36 - py) * t,
          1,
          startSpin + 24 * t,
        ),
      discard,
    );
  }

  function recover(px: number, py: number, miss: boolean) {
    if (miss) {
      setMisses((count) => count + 1);
    }
    if (reduced) {
      reset();
      return;
    }
    setPhase("flying");
    const startSpin = spin.get();
    const startFold = fold.get();
    runFor(
      330,
      (t) => {
        const eased = 1 - (1 - t) ** 3;
        pose(
          px + (START.x - px) * eased,
          py + (START.y - py) * eased,
          startFold * (1 - eased),
          startSpin * (1 - eased),
        );
      },
      reset,
    );
  }

  function toss(px: number, py: number, vx: number, vy: number) {
    const overRim =
      Math.abs(px - MOUTH.x) < CATCH_RADIUS &&
      py > MOUTH.y - 24 &&
      py < MOUTH.y + 13;
    if (overRim && Math.hypot(vx, vy) < 380) {
      land(px, py);
      return;
    }
    const willFlick = vy < -145 || Math.abs(vx) > 250;
    if (reduced || !willFlick) {
      recover(px, py, false);
      return;
    }
    setPhase("flying");
    let last = performance.now();
    const launch = last;
    let ballX = px;
    let ballY = py;
    let velocityX = vx;
    let velocityY = vy;
    let bounced = false;
    let turn = spin.get();
    const initialFold = fold.get();
    function flight(now: number) {
      const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
      last = now;
      const nextX = ballX + velocityX * dt;
      const nextY = ballY + velocityY * dt + 0.5 * GRAVITY * dt * dt;
      velocityY += GRAVITY * dt;
      if (velocityY > 0 && ballY <= CATCH_Y && nextY > CATCH_Y) {
        const impactX =
          ballX + (nextX - ballX) * ((CATCH_Y - ballY) / (nextY - ballY));
        if (Math.abs(impactX - MOUTH.x) <= CATCH_RADIUS) {
          land(impactX, CATCH_Y);
          return;
        }
      }
      ballX = nextX;
      ballY = nextY;
      if (ballX < 13 || ballX > WIDTH - 13) {
        ballX = Math.max(13, Math.min(WIDTH - 13, ballX));
        velocityX *= -0.46;
      }
      if (ballY >= FLOOR && velocityY > 0) {
        if (bounced || velocityY < 120) {
          recover(ballX, FLOOR, true);
          return;
        }
        ballY = FLOOR;
        velocityY *= -0.28;
        velocityX *= 0.61;
        bounced = true;
      }
      if (now - launch > 1600) {
        recover(ballX, ballY, true);
        return;
      }
      turn += dt * (velocityX * 0.9 + (velocityY < 0 ? 55 : 105));
      pose(ballX, ballY, Math.min(1, initialFold + (now - launch) / 120), turn);
      frame.current = requestAnimationFrame(flight);
    }
    frame.current = requestAnimationFrame(flight);
  }

  function coords(event: PointerEvent<HTMLButtonElement>) {
    const box = stage.current?.getBoundingClientRect();
    const scale = box ? WIDTH / box.width : 1;
    return {
      x: (event.clientX - (box?.left ?? 0)) * scale,
      y: (event.clientY - (box?.top ?? 0)) * scale,
    };
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || phase !== "ready") {
      return;
    }
    const p = coords(event);
    grab.current = {
      id: event.pointerId,
      moved: false,
      samples: [{ ...p, time: event.timeStamp }],
      shiftX: p.x - START.x,
      shiftY: p.y - START.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const { current } = grab;
    if (!current || current.id !== event.pointerId) {
      return;
    }
    const p = coords(event);
    const px = p.x - current.shiftX,
      py = p.y - current.shiftY;
    const distance = Math.hypot(px - START.x, py - START.y);
    if (distance < 4 && !current.moved) {
      return;
    }
    if (!current.moved) {
      setPhase("held");
    }
    current.moved = true;
    current.samples = current.samples.filter(
      (sample) => event.timeStamp - sample.time <= 120,
    );
    current.samples.push({ ...p, time: event.timeStamp });
    pose(px, py, Math.min(1, distance / 54), (px - START.x) * 0.32);
  }

  function onRelease(
    event: PointerEvent<HTMLButtonElement>,
    cancelled: boolean,
  ) {
    const { current } = grab;
    if (!current || current.id !== event.pointerId) {
      return;
    }
    grab.current = null;
    if (!current.moved) {
      return;
    }
    ignoreClick.current = true;
    needsFocus.current = document.activeElement === file.current;
    const px = START.x + x.get(),
      py = START.y + y.get();
    if (cancelled) {
      recover(px, py, false);
      return;
    }
    const velocity = readVelocity(current.samples, event.timeStamp);
    toss(px, py, velocity.x, velocity.y);
  }

  return (
    <div
      className={cn(
        "relative grid min-h-[25rem] w-full max-w-[19rem] items-center justify-items-center",
        className,
      )}
      data-paper-phase={phase}
    >
      <AnimatePresence initial={false} mode="wait">
        {phase === "deleted" ? (
          <motion.div
            key="status"
            animate={{ opacity: 1, y: 0 }}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            transition={
              reduced ? DURATION_INSTANT : { duration: 0.23, ease: EASE_OUT }
            }
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-destructive text-destructive-fg">
              <Trash2 aria-hidden="true" size={17} />
            </span>
            <div className="min-w-0 flex-1 text-sm" role="status">
              <p className="font-semibold">File deleted</p>
              <p className="truncate text-muted-foreground text-xs">
                {fileName}
              </p>
            </div>
            <button
              type="button"
              className="focus-ring state-transition min-h-10 rounded-xl border border-input px-3 text-xs outline-none hover:bg-muted"
              ref={attachUndo}
              onClick={() => {
                needsFocus.current = true;
                reset();
                onUndo?.();
              }}
            >
              Undo
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="stage"
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduced ? DURATION_INSTANT : { duration: 0.19, ease: EASE_OUT }
            }
            className="grid justify-items-center"
          >
            <div className="w-full text-left">
              <p className="font-semibold text-lg leading-tight">
                Delete this file?
              </p>
              <p className="mt-1 text-muted-foreground text-xs">
                Crumple {fileName} and toss it into the bin.
              </p>
            </div>
            <div className="relative h-[300px] w-[272px]" ref={stage}>
              <div
                aria-hidden="true"
                className="absolute top-[92px] left-[99px] h-[19px] w-[74px] rounded-[50%] border border-input bg-foreground/20 shadow-inner"
              />
              <motion.button
                ref={attachFile}
                type="button"
                aria-label={`Toss ${fileName} into the bin`}
                aria-disabled={phase === "flying" || phase === "sinking"}
                data-sui-sound-gesture="drag"
                className={cn(
                  "focus-ring absolute top-[205px] left-[105px] z-10 grid size-[62px] cursor-grab touch-none place-items-center rounded-xl outline-none active:cursor-grabbing",
                  phase === "sinking" && "z-0",
                )}
                onPointerDown={(event) => {
                  ignoreClick.current = false;
                  onPointerDown(event);
                }}
                onPointerMove={onPointerMove}
                onPointerUp={(event) => onRelease(event, false)}
                onPointerCancel={(event) => onRelease(event, true)}
                onLostPointerCapture={(event) => onRelease(event, true)}
                onClick={(event) => {
                  if (ignoreClick.current) {
                    ignoreClick.current = false;
                    return;
                  }
                  if (phase !== "ready") {
                    return;
                  }
                  needsFocus.current = event.detail === 0;
                  if (reduced) {
                    land(MOUTH.x, MOUTH.y);
                  } else {
                    toss(START.x, START.y, 0, -610);
                  }
                }}
                style={{ x, y }}
              >
                <motion.span
                  style={{ opacity: paperOpacity, scale: paperScale }}
                  className="absolute inset-3 grid place-items-center rounded-md border border-border bg-card text-muted-foreground shadow-sm"
                >
                  <FileImage aria-hidden="true" size={21} />
                </motion.span>
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 42 42"
                  className="size-10 overflow-visible drop-shadow-sm"
                  style={{
                    opacity: ballOpacity,
                    rotate: spin,
                    scale: ballScale,
                  }}
                >
                  {FACETS.map((points, index) => (
                    <PaperCrease
                      fold={fold}
                      key={points}
                      shape={points}
                      tint={SKINS[index]}
                    />
                  ))}
                </motion.svg>
                <motion.span
                  style={{ opacity: paperOpacity }}
                  className="absolute top-full mt-1 whitespace-nowrap text-muted-foreground text-xs"
                >
                  {fileName}
                </motion.span>
              </motion.button>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[103px] left-[99px] z-[2] h-[76px] w-[74px] bg-linear-to-r from-muted-foreground/40 via-secondary to-muted-foreground/30 shadow-inner [clip-path:path('M0_0_Q37_15_74_0_L66_62_Q64_77_37_76_Q10_77_8_62Z')]"
              />
            </div>
            <div className="flex w-full items-center justify-between gap-3 text-muted-foreground text-xs">
              <span>Flick up, or drop it straight in.</span>
              <span aria-live="polite">
                {misses} {misses === 1 ? "miss" : "misses"}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
