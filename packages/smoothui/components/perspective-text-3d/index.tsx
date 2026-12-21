"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import type { ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { useHydrationSafeReducedMotion } from "../../lib/hydration-motion";

export type PerspectiveTextDriver = "scroll" | "pointer" | "static";
export type PerspectiveTextSplit = "lines" | "words";

export interface PerspectiveText3DProps {
  /** Alternative to `text` when the content is static JSX-free copy. */
  children?: string;
  className?: string;
  /** Scrollable ancestor observed when `driver` is "scroll". */
  container?: RefObject<HTMLElement | null>;
  /** Z-axis separation between lines/words, in pixels. */
  depth?: number;
  driver?: PerspectiveTextDriver;
  /** CSS perspective distance, in pixels. */
  perspective?: number;
  /** Maximum rotation around the X axis, in degrees. */
  rotateX?: number;
  /** Maximum rotation around the Y axis, in degrees. */
  rotateY?: number;
  split?: PerspectiveTextSplit;
  text?: string;
}

const DEFAULT_PERSPECTIVE = 800;
const DEFAULT_DEPTH = 40;
const DEFAULT_ROTATE_X = 8;
const DEFAULT_ROTATE_Y = 10;
const POINTER_RANGE_MULTIPLIER = 2;
const SPRING_TRANSITION = {
  bounce: 0.1,
  duration: 0.25,
  type: "spring" as const,
};

const WHITESPACE_SPLIT_REGEX = /\s+/;

const splitContent = (
  content: string,
  split: PerspectiveTextSplit,
): string[] => {
  if (split === "words") {
    return content
      .split(WHITESPACE_SPLIT_REGEX)
      .filter((segment) => segment.length > 0);
  }
  const lines = content.split("\n").filter((line) => line.length > 0);
  return lines.length > 0 ? lines : [content];
};

interface ScrollPlaneProps {
  children: ReactNode;
  container?: RefObject<HTMLElement | null>;
  rotateX: number;
  rotateY: number;
  target: RefObject<HTMLDivElement | null>;
}

const ScrollPlane = ({
  children,
  container,
  rotateX,
  rotateY,
  target,
}: ScrollPlaneProps) => {
  const { scrollYProgress } = useScroll({ container, target });
  const pitch = useTransform(scrollYProgress, [0, 1], [rotateX, -rotateX]);
  const yaw = useTransform(scrollYProgress, [0, 1], [-rotateY, rotateY]);
  const smoothPitch = useSpring(pitch, SPRING_TRANSITION);
  const smoothYaw = useSpring(yaw, SPRING_TRANSITION);
  return (
    <motion.div
      style={{
        rotateX: smoothPitch,
        rotateY: smoothYaw,
        transformStyle: "preserve-3d",
      }}
    >
      {children}
    </motion.div>
  );
};

/**
 * PerspectiveText3D — text on a 3D plane that tilts and separates in
 * depth. Lines or words are pushed along the Z axis and the whole plane
 * reacts to scroll progress or the pointer.
 */
export default function PerspectiveText3D({
  children,
  className,
  container,
  depth = DEFAULT_DEPTH,
  driver = "static",
  perspective = DEFAULT_PERSPECTIVE,
  rotateX = DEFAULT_ROTATE_X,
  rotateY = DEFAULT_ROTATE_Y,
  split = "words",
  text,
}: PerspectiveText3DProps) {
  const content = text ?? children ?? "";
  const wrapperRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useHydrationSafeReducedMotion();
  const [pointerTilt, setPointerTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || driver !== "pointer" || shouldReduceMotion) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const rect = wrapper.getBoundingClientRect();
      const relativeX = (event.clientX - rect.left) / rect.width - 0.5;
      const relativeY = (event.clientY - rect.top) / rect.height - 0.5;
      setPointerTilt({
        x: -relativeY * rotateX * POINTER_RANGE_MULTIPLIER,
        y: relativeX * rotateY * POINTER_RANGE_MULTIPLIER,
      });
    };
    const handlePointerLeave = () => setPointerTilt({ x: 0, y: 0 });

    wrapper.addEventListener("pointermove", handlePointerMove);
    wrapper.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      wrapper.removeEventListener("pointermove", handlePointerMove);
      wrapper.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [driver, rotateX, rotateY, shouldReduceMotion]);

  const segments = splitContent(content, split);
  const midIndex = (segments.length - 1) / 2;
  const layers = segments.map((segment, index) => (
    <div
      aria-hidden="true"
      // biome-ignore lint/suspicious/noArrayIndexKey: segments have no stable id
      key={index}
      style={{
        display: split === "lines" ? "block" : "inline-block",
        transform: `translateZ(${(index - midIndex) * depth}px)`,
      }}
    >
      {segment}
      {split === "words" && index < segments.length - 1 ? " " : null}
    </div>
  ));

  return (
    <div
      className={cn("inline-block", className)}
      ref={wrapperRef}
      style={{ perspective: shouldReduceMotion ? undefined : perspective }}
    >
      <span className={shouldReduceMotion ? "whitespace-pre-line" : "sr-only"}>
        {content}
      </span>
      {!shouldReduceMotion && driver === "scroll" && (
        <ScrollPlane
          container={container}
          rotateX={rotateX}
          rotateY={rotateY}
          target={wrapperRef}
        >
          {layers}
        </ScrollPlane>
      )}
      {!shouldReduceMotion && driver !== "scroll" && (
        <motion.div
          animate={
            driver === "pointer"
              ? { rotateX: pointerTilt.x, rotateY: pointerTilt.y }
              : { rotateX, rotateY }
          }
          initial={{ rotateX: 0, rotateY: 0 }}
          style={{ transformStyle: "preserve-3d" }}
          transition={SPRING_TRANSITION}
        >
          {layers}
        </motion.div>
      )}
    </div>
  );
}
