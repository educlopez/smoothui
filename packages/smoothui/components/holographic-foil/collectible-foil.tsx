"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type MotionValue,
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EDGE_ETCH, FOIL_TEXTURES } from "./foil-materials";
import type { HolographicFoilProps } from "./index";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const SPRING = { damping: 26, mass: 0.65, stiffness: 190 };
const FACE = "relative isolate overflow-hidden bg-card";
const MASK =
  "linear-gradient(white 0 0) content-box, linear-gradient(white 0 0)";

const clamp = (n: number, max = 1, min = 0) => Math.min(max, Math.max(min, n));

function IdleLight({
  x,
  y,
  speed,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  speed: number;
}) {
  useAnimationFrame((time) => {
    const t = time * 0.000_72 * speed;
    x.set(Math.sin(t) * 0.19);
    y.set(Math.sin(t * 0.67) * 0.13);
  });
  return null;
}

export function CollectibleFoil({
  alt = "",
  backImage,
  children,
  className,
  edgeSparkle = 0.8,
  foilColor = "var(--color-smooth-200, silver)",
  foilOver = true,
  frame = 4,
  glare = 0.5,
  hoverScale = 1.04,
  idle = true,
  image,
  intensity = 0.85,
  preset = "bursts",
  radius = 14,
  scale = 1,
  shadow = true,
  sheenSpeed = 1,
  style,
  tilt = true,
  tiltMax = 14,
  useDeviceOrientation = false,
  width,
}: HolographicFoilProps) {
  const reduce = useReducedMotion();
  const surface = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [orientation, setOrientation] = useState<"off" | "ask" | "on">("off");
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const limit = clamp(tiltMax, 40);
  const rx = useTransform(sy, [-0.5, 0.5], [limit, -limit]);
  const ry = useTransform(sx, [-0.5, 0.5], [-limit, limit]);
  const lx = useTransform(sx, [-0.5, 0.5], [9, 91]);
  const ly = useTransform(sy, [-0.5, 0.5], [11, 89]);
  const angle = useTransform(sx, [-0.5, 0.5], [64, 190]);
  const drift = useTransform(sy, [-0.5, 0.5], ["-14%", "14%"]);
  const light = useMotionTemplate`radial-gradient(ellipse at ${lx}% ${ly}%, white, oklch(1 0 0 / 0.53) 26%, oklch(1 0 0 / 0.13) 53%, transparent 77%)`;
  const specular = useMotionTemplate`radial-gradient(ellipse at ${lx}% ${ly}%, oklch(1 0 0 / 0.6), oklch(1 0 0 / 0.13) 34%, transparent 65%)`;
  const gold = useMotionTemplate`linear-gradient(${angle}deg, oklch(.54 .11 50), oklch(.94 .13 97), oklch(.67 .15 57), oklch(.96 .08 104))`;
  const iridescent = useMotionTemplate`linear-gradient(${angle}deg, oklch(.84 .13 188), oklch(.67 .21 276), oklch(.87 .17 340), oklch(.94 .13 95), oklch(.78 .14 185))`;
  const spectrum = preset === "gold" ? gold : iridescent;
  const amount = clamp(intensity);
  const tilting = tilt && !reduce;
  const hasBack = Boolean(backImage);
  const showBack = hasBack && flipped;
  const turn = useSpring(0, SPRING);
  const frontOpacity = useTransform(turn, (degrees) => (degrees < 90 ? 1 : 0));
  const backOpacity = useTransform(turn, (degrees) => (degrees < 90 ? 0 : 1));
  useEffect(() => {
    if (reduce) {
      turn.jump(0);
    } else {
      turn.set(showBack ? 180 : 0);
    }
  }, [reduce, showBack, turn]);

  const border = clamp(frame, 20);
  const tileSize = (preset === "swirl" ? 280 : 115) / clamp(scale, 5, 0.25);

  useEffect(() => {
    if (!surface.current || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(Boolean(entry?.isIntersecting)),
    );
    observer.observe(surface.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!useDeviceOrientation || reduce || !window.DeviceOrientationEvent) {
      setOrientation("off");
      return;
    }
    const api =
      window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
    setOrientation(api.requestPermission ? "ask" : "on");
  }, [reduce, useDeviceOrientation]);

  useEffect(() => {
    if (orientation !== "on" || reduce) {
      return;
    }
    const move = (event: DeviceOrientationEvent) => {
      if (!hover) {
        x.set(clamp((event.gamma ?? 0) / 64, 0.5, -0.5));
        y.set(clamp((event.beta ?? 0) / 64, 0.5, -0.5));
      }
    };
    window.addEventListener("deviceorientation", move);
    return () => window.removeEventListener("deviceorientation", move);
  }, [hover, orientation, reduce, x, y]);

  const foil =
    amount > 0 ? (
      <motion.div
        className="pointer-events-none absolute inset-0 mix-blend-soft-light"
        aria-hidden="true"
        data-foil-layer="print"
        style={{ maskImage: light, opacity: amount }}
      >
        <motion.div
          className="absolute -inset-[18%]"
          style={{
            backgroundImage: spectrum,
            maskImage: FOIL_TEXTURES[preset],
            maskSize: `${tileSize}px ${tileSize}px`,
            y: drift,
          }}
        />
      </motion.div>
    ) : null;

  return (
    <div
      ref={surface}
      className={cn(
        "relative max-w-full [container-type:inline-size]",
        className,
      )}
      data-foil-preset={preset}
      style={{ width: width ?? (image ? 320 : undefined), ...style }}
      onPointerMove={(event) => {
        if (
          reduce ||
          event.pointerType === "touch" ||
          !matchMedia(FINE_POINTER).matches
        ) {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        if (!(rect.width && rect.height)) {
          return;
        }
        setHover(true);
        x.set(clamp((event.clientX - rect.left) / rect.width - 0.5, 0.5, -0.5));
        y.set(clamp((event.clientY - rect.top) / rect.height - 0.5, 0.5, -0.5));
      }}
      onPointerLeave={() => {
        setHover(false);
        x.set(0);
        y.set(0);
      }}
    >
      {visible &&
      idle &&
      !hover &&
      !reduce &&
      orientation !== "on" &&
      sheenSpeed > 0 ? (
        <IdleLight x={x} y={y} speed={sheenSpeed} />
      ) : null}
      <motion.div
        className="relative"
        style={{
          rotateX: tilting ? rx : 0,
          rotateY: tilting ? ry : 0,
          transformPerspective: 950,
          transformStyle: "preserve-3d",
        }}
        animate={{ scale: hover && !reduce ? clamp(hoverScale, 1.2, 0.8) : 1 }}
        transition={reduce ? { duration: 0 } : SPRING}
      >
        <motion.div
          className={cn("relative", shadow && "shadow-xl")}
          style={{
            borderRadius: radius,
            rotateY: reduce ? 0 : turn,
            transformStyle: "preserve-3d",
          }}
        >
          <motion.div
            className={FACE}
            inert={showBack}
            style={{
              backfaceVisibility: "hidden",
              borderRadius: radius,
              opacity: reduce ? Number(!showBack) : frontOpacity,
            }}
          >
            {!foilOver && foil}
            <div className="relative">
              {image ? (
                <img
                  alt={alt}
                  draggable={false}
                  src={image}
                  className="block h-auto w-full select-none"
                />
              ) : (
                children
              )}
            </div>
            {Boolean(foilOver) && foil}
            {foilOver && amount > 0 ? (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-screen"
                style={{ backgroundImage: specular, opacity: amount * 0.34 }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: foilColor,
                    maskImage: FOIL_TEXTURES[preset],
                    maskSize: `${tileSize}px`,
                    opacity: 0.37,
                  }}
                />
              </motion.div>
            ) : null}
            {amount > 0 && border > 0 && edgeSparkle > 0 ? (
              <div
                aria-hidden="true"
                data-foil-layer="edge"
                className="pointer-events-none absolute inset-0"
                style={{
                  borderRadius: "inherit",
                  maskComposite: "exclude",
                  maskImage: MASK,
                  padding: `${border}cqw`,
                }}
              >
                <motion.div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: spectrum,
                    maskImage: EDGE_ETCH,
                    maskSize: `${65 / clamp(scale, 5, 0.25)}px`,
                    opacity: amount * clamp(edgeSparkle),
                  }}
                />
                <motion.div
                  className="absolute inset-0 mix-blend-screen"
                  style={{
                    backgroundColor: foilColor,
                    maskImage: specular,
                    opacity: amount * clamp(edgeSparkle) * 0.37,
                  }}
                />
              </div>
            ) : null}
            {foilOver && amount > 0 ? (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-screen"
                style={{ maskImage: light, opacity: amount * 0.6 }}
              >
                <motion.div
                  className="absolute -inset-[18%]"
                  style={{
                    backgroundImage: spectrum,
                    maskImage: FOIL_TEXTURES[preset],
                    maskSize: `${tileSize}px`,
                    y: drift,
                  }}
                />
              </motion.div>
            ) : null}
            {glare > 0 && amount > 0 ? (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                style={{
                  backgroundImage: specular,
                  opacity: clamp(glare) * 0.65 * amount,
                }}
              />
            ) : null}
          </motion.div>
          {backImage ? (
            <motion.div
              className="absolute inset-0 overflow-hidden"
              inert={!showBack}
              style={{
                backfaceVisibility: "hidden",
                borderRadius: radius,
                opacity: reduce ? Number(showBack) : backOpacity,
                transform: reduce ? undefined : "rotateY(180deg)",
              }}
            >
              <img
                alt={alt ? `Back of ${alt}` : "Back of card"}
                draggable={false}
                src={backImage}
                className="size-full select-none object-cover"
              />
            </motion.div>
          ) : null}
        </motion.div>
      </motion.div>
      {hasBack ? (
        <button
          type="button"
          className="focus-ring absolute inset-0 cursor-pointer outline-none"
          aria-label={showBack ? "Show front of card" : "Show back of card"}
          onClick={() => setFlipped(!showBack)}
          style={{ borderRadius: radius }}
        />
      ) : null}
      {orientation === "ask" ? (
        <button
          type="button"
          className="focus-ring state-transition absolute right-3 bottom-3 rounded-full bg-card px-3 py-1.5 text-foreground text-xs outline-none"
          onClick={async () => {
            const api =
              window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
                requestPermission?: () => Promise<"granted" | "denied">;
              };
            try {
              setOrientation(
                (await api.requestPermission?.()) === "granted" ? "on" : "off",
              );
            } catch {
              setOrientation("off");
            }
          }}
        >
          Enable tilt
        </button>
      ) : null}
    </div>
  );
}
