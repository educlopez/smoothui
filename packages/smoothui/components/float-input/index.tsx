"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  useId,
  useState,
} from "react";

export type FloatInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "onChange" | "value" | "defaultValue" | "children"
> & {
  defaultValue?: string;
  icon?: ReactNode;
  inputClassName?: string;
  label: string;
  labelClassName?: string;
  onChange?: (value: string) => void;
  value?: string;
};

export default function FloatInput({
  value,
  defaultValue = "",
  onChange,
  label,
  placeholder,
  className,
  inputClassName,
  labelClassName,
  icon,
  id,
  type = "text",
  ...inputProps
}: FloatInputProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const [uncontrolled, setUncontrolled] = useState(defaultValue);

  return (
    <div className={cn("relative flex w-full items-center", className)}>
      <input
        {...inputProps}
        className={cn(
          "peer focus-ring min-h-12 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground outline-none placeholder:text-transparent focus:placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive md:text-sm",
          icon && "ps-10",
          inputClassName,
        )}
        id={fieldId}
        onChange={(event) => {
          const next = event.currentTarget.value;
          setUncontrolled(next);
          onChange?.(next);
        }}
        placeholder={placeholder || " "}
        type={type}
        value={value ?? uncontrolled}
      />
      {icon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-1/2 grid size-4 -translate-y-1/2 place-items-center text-muted-foreground peer-focus:text-foreground peer-disabled:opacity-60 [&>svg]:size-4"
        >
          {icon}
        </span>
      ) : null}
      <label
        className={cn(
          "pointer-events-none absolute top-0 max-w-[calc(100%-1.5rem)] origin-left -translate-y-1/2 truncate rounded-sm bg-card px-1 text-muted-foreground text-xs transition-[translate,scale,color] duration-200 peer-placeholder-shown:translate-y-[calc(1.5rem-50%)] peer-placeholder-shown:scale-[1.16] peer-focus:-translate-y-1/2 peer-focus:scale-100 peer-focus:text-brand-ink peer-disabled:opacity-60 peer-aria-invalid:text-destructive motion-reduce:transition-none rtl:origin-right",
          icon ? "start-9 max-w-[calc(100%-3rem)]" : "start-2",
          labelClassName,
        )}
        htmlFor={fieldId}
      >
        {label}
      </label>
    </div>
  );
}
