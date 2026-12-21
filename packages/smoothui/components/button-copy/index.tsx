"use client";

import SmoothButton, {
  type SmoothButtonProps,
} from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { Check, Copy, LoaderCircle, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";

export type ButtonCopyProps = Omit<
  SmoothButtonProps,
  | "asChild"
  | "children"
  | "loading"
  | "prefix"
  | "shape"
  | "size"
  | "suffix"
  | "variant"
> & {
  /** Time the success state remains visible, in milliseconds. */
  duration?: number;
  errorIcon?: ReactNode;
  idleIcon?: ReactNode;
  /** Minimum total time in the loading state, not an extra delay after copying. */
  loadingDuration?: number;
  loadingIcon?: ReactNode;
  /** Overrides the built-in clipboard write when supplied. Reject to signal failure. */
  onCopy?: () => Promise<void> | void;
  successIcon?: ReactNode;
  /** Text to write with the Clipboard API when no onCopy callback is supplied. */
  text?: string;
};

const labels = {
  error: "Copy failed. Try again",
  idle: "Copy",
  loading: "Copying...",
  success: "Copied",
} as const;

export default function ButtonCopy({
  onCopy,
  onClick,
  idleIcon = <Copy size={16} />,
  loadingIcon = <LoaderCircle className="motion-safe:animate-spin" size={16} />,
  successIcon = <Check size={16} />,
  errorIcon = <RotateCcw size={16} />,
  className,
  duration = 2000,
  loadingDuration = 180,
  disabled = false,
  text,
  type = "button",
  "aria-label": accessibleName = labels.idle,
  "aria-disabled": ariaDisabled,
  ...props
}: ButtonCopyProps) {
  const [state, setState] = useState<keyof typeof labels>("idle");
  const reduce = useReducedMotion();
  const requestId = useRef(0);
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blocked = disabled || ariaDisabled === true || ariaDisabled === "true";

  useEffect(
    () => () => {
      requestId.current += 1;
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const copy = async () => {
    pending.current = true;
    const request = ++requestId.current;
    const started = performance.now();
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setState("loading");
    try {
      if (onCopy) {
        await onCopy();
      } else if (text === undefined) {
        throw new Error("Provide text or onCopy");
      } else {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      if (request === requestId.current) {
        pending.current = false;
        setState("error");
      }
      return;
    }
    if (request !== requestId.current) {
      return;
    }
    const finish = () => {
      pending.current = false;
      setState("success");
      timer.current = setTimeout(() => setState("idle"), Math.max(0, duration));
    };
    const remaining = loadingDuration - (performance.now() - started);
    if (!reduce && remaining > 0) {
      timer.current = setTimeout(finish, remaining);
    } else {
      finish();
    }
  };

  const icon = {
    error: errorIcon,
    idle: idleIcon,
    loading: loadingIcon,
    success: successIcon,
  }[state];

  return (
    <>
      <SmoothButton
        {...props}
        aria-disabled={state === "loading" || blocked || undefined}
        aria-label={state === "idle" ? accessibleName : labels[state]}
        className={cn(
          "focus-ring grid size-11 shrink-0 place-items-center overflow-hidden bg-card p-0",
          state === "success" && "text-green-ink",
          state === "error" && "text-destructive-ink",
          className,
        )}
        disabled={disabled}
        onClick={async (event) => {
          if (blocked || pending.current) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          if (!event.defaultPrevented) {
            await copy();
          }
        }}
        shape="pill"
        size="icon"
        type={type}
        variant="outline"
      >
        <span
          aria-hidden="true"
          className="relative grid size-5 place-items-center"
        >
          <AnimatePresence initial={false}>
            <motion.span
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="absolute inset-0 grid place-items-center"
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 9 }}
              initial={
                reduce ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: -9 }
              }
              key={state}
              transition={reduce ? DURATION_INSTANT : SPRING_SNAPPY}
            >
              {icon}
            </motion.span>
          </AnimatePresence>
        </span>
      </SmoothButton>
      <span className="sr-only" role="status">
        {state === "idle" ? "" : labels[state]}
      </span>
    </>
  );
}
