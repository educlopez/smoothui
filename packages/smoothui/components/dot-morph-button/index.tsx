"use client";

import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export interface DotMorphButtonProps {
  className?: string;
  label: string;
  onClick?: () => void;
}

export function DotMorphButton({
  label,
  className = "",
  onClick,
}: DotMorphButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <SmoothButton
      className={cn(
        "flex items-center gap-3 rounded-full border bg-background",
        className,
      )}
      onClick={onClick}
      onBlur={() => setIsFocused(false)}
      onFocus={(event) =>
        setIsFocused(event.currentTarget.matches(":focus-visible"))
      }
      onPointerEnter={(event) => {
        if (
          event.pointerType === "mouse" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches
        ) {
          setIsHovered(true);
        }
      }}
      onPointerLeave={() => setIsHovered(false)}
      type="button"
    >
      <motion.span
        animate={
          !shouldReduceMotion && (isHovered || isFocused)
            ? { scaleX: 0.75, scaleY: 1.75 }
            : { scaleX: 1, scaleY: 1 }
        }
        aria-hidden="true"
        className="inline-block size-4 shrink-0 rounded-full bg-brand"
        initial={false}
        transition={shouldReduceMotion ? DURATION_INSTANT : SPRING_SNAPPY}
      />
      <span className="select-none font-medium text-2xl text-foreground">
        {label}
      </span>
    </SmoothButton>
  );
}

export default DotMorphButton;
