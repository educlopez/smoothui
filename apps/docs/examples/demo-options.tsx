"use client";

import { useOutsidePress } from "@docs/hooks/use-outside-press";
import { cn } from "@repo/shadcn-ui/lib/utils";
import Select, {
  type SelectOptionProps,
  type SelectProps,
} from "@repo/smoothui/components/select";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const ROW =
  "relative flex min-h-10 w-full min-w-0 items-center gap-2 rounded-md bg-foreground/[0.04] px-2.5 text-sm state-transition hover:bg-foreground/[0.08]";
const LABEL = "min-w-0 truncate text-foreground/65";
const INPUT_AREA =
  "absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default";
const INPUT_FOCUS =
  "focus-ring outline-none has-focus-visible:ring-inset has-focus-visible:ring-ring/80 has-focus-visible:ring-[3px]";

interface OptionsSize {
  closedHeight: number;
  closedWidth: number;
  openHeight: number;
  openWidth: number;
}

export function DemoOptionsPanel({
  children,
  includeChildFrames,
  label = "Options",
}: {
  children: ReactNode;
  includeChildFrames?: boolean;
  label?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<OptionsSize>();
  const trigger = useRef<HTMLButtonElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLFieldSetElement>(null);
  const close = useCallback((event: PointerEvent) => {
    const shell = shellRef.current;
    const menuId = shell
      ?.querySelector('[role="combobox"][aria-expanded="true"]')
      ?.getAttribute("aria-controls");
    const menu = menuId ? shell?.ownerDocument.getElementById(menuId) : null;
    if (!(menu && event.composedPath().includes(menu))) {
      setOpen(false);
    }
  }, []);
  useOutsidePress({
    active: open,
    boundary: shellRef,
    includeChildFrames,
    onOutsidePress: close,
  });

  useLayoutEffect(() => {
    const button = trigger.current;
    const panel = content.current;
    const shell = shellRef.current;
    if (!(button && panel && shell)) {
      return;
    }

    // Both endpoints stay measurable even while closed. Moving the panel
    // out of normal flow keeps the button pinned as the shell clips it.
    const measure = () => {
      const style = getComputedStyle(shell);
      const chromeX =
        Number.parseFloat(style.borderLeftWidth) +
        Number.parseFloat(style.borderRightWidth) +
        Number.parseFloat(style.paddingLeft) +
        Number.parseFloat(style.paddingRight);
      const chromeY =
        Number.parseFloat(style.borderTopWidth) +
        Number.parseFloat(style.borderBottomWidth) +
        Number.parseFloat(style.paddingTop) +
        Number.parseFloat(style.paddingBottom);
      const closedHeight = button.offsetHeight + chromeY;
      const closedWidth = button.offsetWidth + chromeX;
      const openHeight = closedHeight + panel.offsetHeight;
      const openWidth = Math.max(closedWidth, panel.offsetWidth + chromeX);

      setSize((current) =>
        current?.closedHeight === closedHeight &&
        current.closedWidth === closedWidth &&
        current.openHeight === openHeight &&
        current.openWidth === openWidth
          ? current
          : { closedHeight, closedWidth, openHeight, openWidth },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    observer.observe(panel);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useLayoutEffect(() => {
    if (open) {
      content.current
        ?.querySelector<HTMLElement>(
          "select:not(:disabled), input:not(:disabled), button:not(:disabled)",
        )
        ?.focus({ preventScroll: true });
    }
  }, [open]);

  return (
    <div
      className="z-20 flex max-w-full justify-end self-end [[data-live-demo-preview]_&]:fixed [[data-live-demo-preview]_&]:right-4 [[data-live-demo-preview]_&]:bottom-[max(1.5rem,env(safe-area-inset-bottom))] [[data-live-demo-preview]_&]:max-w-[calc(100vw-2rem)]"
      data-demo-options=""
    >
      <div
        className={cn(
          "overlay-surface portfolio-float-surface relative flex w-fit max-w-full flex-col justify-end overflow-hidden rounded-lg border border-border bg-popover p-[var(--portfolio-float-padding)] text-popover-foreground motion-reduce:transition-none",
          open
            ? "transition-[width,height] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]"
            : "transition-[width,height] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]",
        )}
        data-demo-options-island=""
        ref={shellRef}
        onKeyDown={(event) => {
          if (
            open &&
            event.key === "Escape" &&
            !shellRef.current?.querySelector(
              '[role="combobox"][aria-expanded="true"]',
            )
          ) {
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }
        }}
        style={{
          height: open ? size?.openHeight : size?.closedHeight,
          width: open ? size?.openWidth : size?.closedWidth,
        }}
      >
        <fieldset
          className={cn(
            "absolute right-[var(--portfolio-float-padding)] bottom-[calc(var(--portfolio-float-padding)+var(--portfolio-float-control-height))] m-0 w-[min(19rem,calc(100vw-2.75rem))] min-w-0 border-border border-b p-1 transition-opacity motion-reduce:transition-none",
            open
              ? "opacity-100 delay-50 duration-150"
              : "opacity-0 duration-100",
          )}
          aria-hidden={!open}
          id={id}
          inert={!open}
          ref={content}
        >
          <legend className="sr-only">Controls</legend>
          <div className="flex max-h-[min(55dvh,24rem)] flex-col gap-1 overflow-y-auto overscroll-contain p-0.5">
            {children}
          </div>
        </fieldset>
        <button
          aria-controls={id}
          aria-expanded={open}
          className="float-trigger shrink-0 self-end whitespace-nowrap"
          onClick={() => setOpen((previous) => !previous)}
          ref={trigger}
          type="button"
        >
          <SlidersHorizontal
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          {label}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
              open && "rotate-180",
            )}
          />
        </button>
      </div>
    </div>
  );
}

export function DemoOptionSelect({
  label,
  options,
  value,
  "aria-label": ariaLabel = label,
  ...props
}: Omit<SelectProps, "children" | "options" | "value"> & {
  label: string;
  options: readonly SelectOptionProps[];
  value: string;
}) {
  return (
    <div
      className={cn(
        ROW,
        "grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] bg-transparent px-1 hover:bg-transparent",
      )}
    >
      <span aria-hidden="true" className={LABEL}>
        {label}
      </span>
      <Select
        {...props}
        aria-label={ariaLabel}
        className="min-w-0 bg-foreground/[0.04] text-foreground"
        options={[...options]}
        value={value}
      />
    </div>
  );
}

export function DemoOptionRange({
  label,
  max,
  min,
  unit,
  value,
  ...props
}: Omit<ComponentPropsWithoutRef<"input">, "type" | "min" | "max" | "value"> & {
  label: string;
  max: number;
  min: number;
  unit?: string;
  value: number;
}) {
  const fill =
    max > min
      ? Math.max(0, Math.min(100, ((value - min) * 100) / (max - min)))
      : 0;
  return (
    <label
      className={cn(
        ROW,
        INPUT_FOCUS,
        "isolate justify-between overflow-hidden",
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 bg-foreground/[0.08]"
        style={{ width: `${fill}%` }}
      />
      <span className={LABEL}>{label}</span>
      <span aria-hidden="true" className="shrink-0 font-mono tabular-nums">
        {value}
        <span className="text-foreground/55">{unit}</span>
      </span>
      <input
        aria-valuetext={
          unit || !Number.isInteger(value) ? `${value}${unit ?? ""}` : undefined
        }
        className={INPUT_AREA}
        max={max}
        min={min}
        type="range"
        value={value}
        {...props}
      />
    </label>
  );
}

export function DemoOptionButton({
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button">) {
  return (
    <button
      className={cn(
        ROW,
        "focus-ring justify-center text-foreground/75 outline-none hover:text-foreground enabled:cursor-pointer disabled:opacity-60 aria-pressed:bg-foreground/12",
        className,
      )}
      type={type}
      {...props}
    />
  );
}
