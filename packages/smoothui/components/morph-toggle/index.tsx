"use client";

import { cn } from "@repo/smoothui-utils";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";

export type MorphToggleProps = Omit<
  ComponentPropsWithRef<"button">,
  "children" | "onChange" | "role" | "aria-checked"
> & {
  /** Controlled checked state. */
  checked?: boolean;
  /** Initial checked state when uncontrolled. */
  defaultChecked?: boolean;
  /** Icons for on/off states, used with the icon variant. */
  icons?: { on: ReactNode; off: ReactNode };
  /** Accessible label. Use aria-labelledby to link visible text instead. */
  label?: string;
  onChange?: (checked: boolean) => void;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "morph" | "icon";
};

const SIZES = {
  lg: {
    icon: "size-3.5",
    thumb: "size-6",
    track: "w-[52px] h-7",
    travel: "translate-x-6 rtl:-translate-x-6",
  },
  md: {
    icon: "size-3",
    thumb: "size-5",
    track: "w-11 h-6",
    travel: "translate-x-5 rtl:-translate-x-5",
  },
  sm: {
    icon: "size-2.5",
    thumb: "size-4",
    track: "w-9 h-5",
    travel: "translate-x-4 rtl:-translate-x-4",
  },
};

const MorphToggle = ({
  checked: controlledChecked,
  defaultChecked = false,
  onChange,
  variant = "default",
  icons,
  size = "sm",
  disabled = false,
  label,
  className,
  onClick,
  type = "button",
  "aria-label": ariaLabel,
  "aria-disabled": ariaDisabled,
  ...props
}: MorphToggleProps) => {
  const reduce = useReducedMotion();
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const checked = controlledChecked ?? internalChecked;
  const blocked = disabled || ariaDisabled === true || ariaDisabled === "true";
  const activeTrack = checked ? "bg-brand" : "bg-foreground/40";
  const disabledTrack = checked ? "bg-muted-foreground" : "bg-foreground/35";
  const config = SIZES[size];
  const thumbRef = useRef<HTMLSpanElement>(null);
  const deformation = useRef<Animation | null>(null);
  const previous = useRef(checked);

  useEffect(() => {
    const changed = previous.current !== checked;
    previous.current = checked;
    const thumb = thumbRef.current;
    if (variant !== "morph" || reduce || typeof thumb?.animate !== "function") {
      deformation.current?.cancel();
      return;
    }
    if (!changed) {
      return;
    }
    const start = getComputedStyle(thumb).transform;
    deformation.current?.cancel();
    deformation.current = thumb.animate(
      [
        { transform: start === "none" ? "scale(1)" : start },
        { offset: 0.42, transform: "scale(1.16, 0.91)" },
        { transform: "scale(1)" },
      ],
      { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  }, [checked, reduce, variant]);

  useEffect(() => () => deformation.current?.cancel(), []);

  return (
    <button
      {...props}
      aria-checked={checked}
      aria-disabled={ariaDisabled}
      aria-label={ariaLabel ?? label}
      className={cn(
        "focus-ring state-transition relative inline-flex shrink-0 items-center rounded-full p-0.5 shadow-xs outline-none pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:min-h-10 pointer-coarse:after:min-w-10 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']",
        blocked ? "cursor-not-allowed" : "cursor-pointer",
        blocked ? disabledTrack : activeTrack,
        config.track,
        className,
      )}
      disabled={disabled}
      onClick={(event) => {
        if (blocked) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
        if (!event.defaultPrevented) {
          setInternalChecked(!checked);
          onChange?.(!checked);
        }
      }}
      role="switch"
      type={type}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none relative grid place-items-center transition-transform duration-200 ease-out motion-reduce:transition-none",
          config.thumb,
          checked && config.travel,
        )}
      >
        <span
          className={cn(
            "absolute inset-0 rounded-full",
            checked || blocked
              ? "bg-thumb"
              : "bg-background dark:bg-foreground",
            blocked && "shadow-sm",
          )}
          data-morph-thumb=""
          ref={thumbRef}
        />
        {variant === "icon" && icons ? (
          <AnimatePresence initial={false}>
            <motion.span
              animate={{ opacity: 1, rotate: 0 }}
              className={cn(
                "absolute grid place-items-center text-brand-action-ink [&_svg]:size-full",
                config.icon,
              )}
              exit={reduce ? { opacity: 0 } : { opacity: 0, rotate: -35 }}
              initial={reduce ? { opacity: 1 } : { opacity: 0, rotate: 35 }}
              key={checked ? "on" : "off"}
              transition={reduce ? DURATION_INSTANT : SPRING_DEFAULT}
            >
              {checked ? icons.on : icons.off}
            </motion.span>
          </AnimatePresence>
        ) : null}
      </span>
    </button>
  );
};

export default MorphToggle;
