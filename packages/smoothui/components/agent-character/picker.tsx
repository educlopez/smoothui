"use client";

import { cn } from "@repo/smoothui-utils";
import {
  type ComponentPropsWithoutRef,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import AgentCharacter from "./character";
import type { AgentCharacterConfig } from "./characters";

export type AgentCharacterPickerOption = Partial<AgentCharacterConfig> & {
  /** Name read by screen readers; also the seed of the character */
  label: string;
  /** Value reported when it is chosen */
  value: string;
};

export type AgentCharacterPickerProps = Omit<
  ComponentPropsWithoutRef<"fieldset">,
  "children" | "defaultValue" | "onChange"
> & {
  /** Characters to choose from */
  options: readonly AgentCharacterPickerOption[];
  /** Accessible name of the group */
  label?: string;
  /** Selected value (controlled). Use null for no selection */
  value?: string | null;
  /** Initial value (uncontrolled) */
  defaultValue?: string;
  /** Called with the chosen value */
  onValueChange?: (value: string) => void;
  /** Form field name */
  name?: string;
  /** Character size in pixels */
  size?: number;
};

export const AgentCharacterPicker = ({
  className,
  defaultValue,
  form,
  label = "Character",
  name,
  onValueChange,
  options,
  size = 64,
  value,
  ...props
}: AgentCharacterPickerProps) => {
  const fallbackName = useId();
  const [internal, setInternal] = useState<string | null>(defaultValue ?? null);
  const [resets, setResets] = useState(0);
  const selected = value === undefined ? internal : value;
  const ref = useRef<HTMLFieldSetElement>(null);
  const latestDefault = useRef(defaultValue);

  useEffect(() => {
    latestDefault.current = defaultValue;
  }, [defaultValue]);

  useEffect(() => {
    let timer = 0;
    // Listening on the document covers a form that mounts after the picker.
    const handleReset = (event: Event) => {
      const owner = ref.current?.form;
      if (!owner || event.target !== owner) {
        return;
      }
      // A task, not a microtask: on a real click, microtasks run between
      // listeners, before a later one has had the chance to cancel the reset.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!event.defaultPrevented) {
          setInternal(latestDefault.current ?? null);
          // The browser moved the radios on its own; new ones match the state.
          setResets((count) => count + 1);
        }
      });
    };
    document.addEventListener("reset", handleReset, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("reset", handleReset, true);
    };
  }, []);

  return (
    <fieldset
      className={cn(
        "grid min-w-0 grid-cols-5 gap-1 border-0 p-0 disabled:opacity-50",
        className,
      )}
      data-slot="agent-character-picker"
      form={form}
      ref={ref}
      {...props}
    >
      <legend className="sr-only">{label}</legend>
      {options.map(({ label: optionLabel, value: optionValue, ...look }) => (
        <label
          className="state-transition relative grid min-h-10 cursor-pointer place-items-center rounded-xl p-1 hover:bg-foreground/5 has-disabled:cursor-not-allowed has-checked:bg-brand/15 has-checked:ring-2 has-checked:ring-brand has-focus-visible:ring-[3px] has-focus-visible:ring-ring/80 has-checked:ring-inset"
          key={optionValue}
        >
          <input
            aria-label={optionLabel}
            checked={selected === optionValue}
            className="absolute inset-0 size-full cursor-[inherit] appearance-none opacity-0"
            form={form}
            key={resets}
            name={name ?? fallbackName}
            onChange={() => {
              setInternal(optionValue);
              onValueChange?.(optionValue);
            }}
            type="radio"
            value={optionValue}
          />
          <AgentCharacter
            aria-hidden="true"
            className="pointer-events-none"
            seed={optionLabel}
            size={size}
            {...look}
          />
        </label>
      ))}
    </fieldset>
  );
};
