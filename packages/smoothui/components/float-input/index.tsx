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
          "peer state-transition focus-ring h-(--sui-control) w-full rounded-md border border-input bg-card px-3 text-base text-foreground shadow-xs outline-none placeholder:text-transparent focus:placeholder:text-muted-foreground focus-visible:border-transparent disabled:cursor-not-allowed disabled:border-foreground/20 disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:pointer-fine:text-sm dark:aria-invalid:ring-destructive/40",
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
          "pointer-events-none absolute top-0 max-w-[calc(100%-1.5rem)] origin-left -translate-y-1/2 truncate rounded-sm bg-card px-1 text-muted-foreground text-xs transition-[translate,scale,color] duration-200 peer-placeholder-shown:translate-y-[calc(var(--sui-control)/2-50%)] peer-placeholder-shown:scale-[1.16] peer-focus:-translate-y-1/2 peer-focus:scale-100 peer-focus:text-brand-ink peer-disabled:bg-muted peer-aria-invalid:text-destructive-ink motion-reduce:transition-none rtl:origin-right",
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
