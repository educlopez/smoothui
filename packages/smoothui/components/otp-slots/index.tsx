"use client";

import { cn } from "@repo/smoothui-utils";
import { OTPInput, OTPInputContext, REGEXP_ONLY_DIGITS } from "input-otp";
import { MinusIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, type ReactNode, useContext } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

const NON_DIGITS = /[^0-9]/g;
const digitsOnly = (text: string) => text.replace(NON_DIGITS, "");

export type OtpSlotsProps = Omit<
  ComponentPropsWithRef<typeof OTPInput>,
  "children" | "render" | "maxLength" | "onComplete" | "pattern"
> & {
  maxLength?: number;
  onComplete?: (value: string) => void;
};

function InputOTP({
  className,
  containerClassName,
  maxLength = 6,
  children,
  pasteTransformer,
  "aria-label": label = "One-time password input",
  ...props
}: OtpSlotsProps & { children: ReactNode }) {
  return (
    <OTPInput
      {...props}
      aria-label={label}
      className={cn("disabled:cursor-not-allowed", className)}
      containerClassName={cn(
        "group/otp flex w-fit max-w-full items-center gap-1.5 sm:gap-2",
        containerClassName,
      )}
      data-slot="input-otp"
      maxLength={maxLength}
      pasteTransformer={(text) => digitsOnly(pasteTransformer?.(text) ?? text)}
      pattern={REGEXP_ONLY_DIGITS}
    >
      {children}
    </OTPInput>
  );
}

function InputOTPGroup({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn("flex min-w-0 items-center gap-1 sm:gap-1.5", className)}
      data-slot="input-otp-group"
    >
      {children}
    </div>
  );
}

function InputOTPSlot({
  index,
  className,
}: {
  index: number;
  className?: string;
}) {
  const { char, hasFakeCaret, isActive } =
    useContext(OTPInputContext)?.slots[index] ?? {};
  const reduce = useReducedMotion();
  const transition = reduce
    ? DURATION_INSTANT
    : { duration: 0.18, ease: EASE_OUT };

  return (
    <div
      aria-hidden="true"
      className={cn(
        "state-transition relative grid h-(--sui-control) w-(--sui-control) min-w-5 shrink place-items-center overflow-hidden rounded-md border border-input bg-card font-medium font-mono text-base text-foreground shadow-xs",
        isActive && "z-10 border-ring ring-3 ring-ring/80",
        char && "bg-primary text-primary-foreground",
        "group-has-[[aria-invalid=true]]/otp:border-destructive group-has-disabled/otp:border-foreground/20 group-has-disabled/otp:bg-muted group-has-disabled/otp:text-muted-foreground group-has-[[aria-invalid=true]]/otp:ring-destructive/20 dark:group-has-[[aria-invalid=true]]/otp:ring-destructive/40",
        className,
      )}
      data-active={isActive}
      data-slot="input-otp-slot"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {char ? (
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            key={char}
            transition={transition}
          >
            {char}
          </motion.span>
        ) : null}
      </AnimatePresence>
      {hasFakeCaret ? (
        <span className="pointer-events-none absolute h-4 w-px rounded-full bg-foreground" />
      ) : null}
    </div>
  );
}

function InputOTPSeparator() {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center text-muted-foreground"
      data-slot="input-otp-separator"
    >
      <MinusIcon size={12} />
    </span>
  );
}

export function OtpSlots({ maxLength = 6, ...props }: OtpSlotsProps) {
  const length = Number.isFinite(maxLength)
    ? Math.min(12, Math.max(1, Math.trunc(maxLength)))
    : 6;
  const indexes = Array.from({ length }, (_, index) => index);
  const split = length > 4 ? Math.ceil(length / 2) : length;
  const group = (start: number, end: number) => (
    <InputOTPGroup>
      {indexes.slice(start, end).map((index) => (
        <InputOTPSlot index={index} key={index} />
      ))}
    </InputOTPGroup>
  );

  return (
    <InputOTP {...props} maxLength={length}>
      {group(0, split)}
      {split < length ? (
        <>
          <InputOTPSeparator />
          {group(split, length)}
        </>
      ) : null}
    </InputOTP>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
export default OtpSlots;
