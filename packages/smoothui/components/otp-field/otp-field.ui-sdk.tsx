"use client";

import { cn } from "@repo/smoothui-utils";
import { OTPInput, OTPInputSlot } from "@ui-sdk/react/otp-input";
import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useCallback,
  useId,
} from "react";

interface OTPControlBinding {
  /** Native blur listener for the OTP's single text input. */
  onBlur?: (event: FocusEvent) => void;
  /** Focus or register the OTP's single text input. */
  ref?: Ref<HTMLInputElement>;
}

export interface OTPFieldProps
  extends
    OTPControlBinding,
    Pick<
      ComponentProps<typeof OTPInput>,
      | "aria-describedby"
      | "aria-errormessage"
      | "aria-invalid"
      | "aria-labelledby"
      | "autoComplete"
      | "autoFocus"
      | "form"
      | "required"
    > {
  /** Accessible name when there is no visible `label` */
  "aria-label"?: string;
  /** Optional CSS class for the root */
  className?: string;
  /** Uncontrolled initial value */
  defaultValue?: string;
  /** Disable all slots */
  disabled?: boolean;
  /** Visible label above the slots */
  label?: string;
  /** Number of digit slots (default 6) */
  length?: number;
  /** Obscure characters (shared-screen friendly) */
  mask?: boolean;
  /** Form name */
  name?: string;
  /** Called when the OTP string changes */
  onValueChange?: (value: string) => void;
  /** Placeholder character for empty slots */
  placeholder?: string;
  /** Controlled value */
  value?: string;
}

export type OTPFieldRootProps = Omit<
  ComponentProps<typeof OTPInput>,
  "className" | "maxLength" | "onBlur" | "ref"
> &
  OTPControlBinding & {
    className?: string;
    length?: number;
  };

/** A visual slot, not a separate input. Register the actual control on the root. */
export interface OTPFieldInputProps {
  className?: string;
  index: number;
  masked?: boolean;
  placeholder?: string;
}

const SLOT_CLASS =
  "m-0 h-(--sui-control) w-(--sui-control) min-w-0 shrink rounded-md shadow-xs border border-input bg-card text-center font-medium text-base md:pointer-fine:text-sm tabular-nums outline-none state-transition placeholder:text-muted-foreground focus-visible:border-transparent focus-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground data-disabled:cursor-not-allowed data-disabled:bg-muted";

export function OTPFieldRoot({
  className,
  length,
  onBlur,
  ref,
  ...props
}: OTPFieldRootProps) {
  const bindControl = useCallback(
    (root: HTMLDivElement | null) => {
      if (!(root && (ref || onBlur))) {
        return;
      }
      // The pinned SDK renders one actual input inside the root, alongside its visual slots.
      const input = root.querySelector<HTMLInputElement>(
        'input[data-slot="otp-input-control"]',
      );
      if (!input) {
        return;
      }
      const cleanup = typeof ref === "function" ? ref(input) : undefined;
      if (ref && typeof ref !== "function") {
        ref.current = input;
      }
      if (onBlur) {
        input.addEventListener("blur", onBlur);
      }
      return () => {
        if (onBlur) {
          input.removeEventListener("blur", onBlur);
        }
        if (typeof cleanup === "function") {
          cleanup();
        } else if (typeof ref === "function") {
          ref(null);
        } else if (ref) {
          ref.current = null;
        }
      };
    },
    [onBlur, ref],
  );

  return (
    <OTPInput
      maxLength={length}
      className={cn("flex w-full gap-2", className)}
      data-slot="otp-field"
      ref={bindControl}
      {...props}
    />
  );
}

export const OTPFieldInput = ({
  className,
  index,
  masked,
  placeholder,
}: OTPFieldInputProps) => (
  <OTPInputSlot
    className={cn(SLOT_CLASS, className)}
    data-slot="otp-field-input"
    index={index}
  >
    {(state) => {
      if (!state.char) {
        return placeholder;
      }
      return masked ? "•" : state.char;
    }}
  </OTPInputSlot>
);

/**
 * SmoothUI OTP Field — UI SDK edition.
 * Convenience API that renders `length` digit slots.
 */
export default function OTPField({
  "aria-label": ariaLabel,
  className,
  defaultValue,
  disabled,
  label,
  length = 6,
  mask = false,
  name,
  onValueChange,
  placeholder = "•",
  value,
  ...inputProps
}: OTPFieldProps) {
  const id = useId();
  const slots: ReactNode[] = [];

  for (let index = 0; index < length; index += 1) {
    slots.push(
      <OTPFieldInput
        index={index}
        key={index}
        masked={mask}
        placeholder={placeholder}
      />,
    );
  }

  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full flex-col items-start gap-1.5",
        className,
      )}
    >
      {label ? (
        <label className="font-medium text-sm leading-none" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <OTPFieldRoot
        {...inputProps}
        aria-label={label ? undefined : ariaLabel}
        defaultValue={defaultValue}
        disabled={disabled}
        id={id}
        length={length}
        name={name}
        onValueChange={(next) => {
          onValueChange?.(next);
        }}
        value={value}
      >
        {slots}
      </OTPFieldRoot>
    </div>
  );
}
