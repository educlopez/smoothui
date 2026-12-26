"use client";
import { cn } from "@repo/smoothui-utils";
import { Check, ChevronsUpDown } from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { FRACTURE_MARGIN, paintMenuFracture, rasterMenu } from "./menu-raster";

export interface CascadeOption {
  label: string;
  tone?: string;
  value: string;
}
export interface PixelCascadeProps {
  className?: string;
  defaultValue?: string;
  label?: string;
  onValueChange?: (value: string) => void;
  options: readonly CascadeOption[];
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export default function PixelCascade({
  className,
  label = "Vibe",
  options,
  defaultValue,
  onValueChange,
}: PixelCascadeProps) {
  const [selected, setSelected] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === defaultValue),
    ),
  );
  const [highlight, setHighlight] = useState(selected);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const visual = useRef(0);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!region.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  const tone = options[selected]?.tone;
  useLayoutEffect(() => {
    const node = canvas.current;
    const panel = menu.current;
    if (!(node && panel)) {
      return;
    }
    const finish = (target: number) => {
      visual.current = target;
      panel.style.opacity = target ? "1" : "0";
      node.hidden = true;
    };
    const to = open ? 1 : 0;
    const from = visual.current;
    cancelAnimationFrame(raf.current);
    const context = node.getContext("2d");
    if (from === to || reduced || !context) {
      finish(to);
      return;
    }
    const bounds = panel.getBoundingClientRect();
    const w = Math.ceil(bounds.width);
    const h = Math.ceil(bounds.height);
    const raster = rasterMenu(panel, w, h);
    if (!raster) {
      finish(to);
      return;
    }
    node.width = w + FRACTURE_MARGIN * 2;
    node.height = h + FRACTURE_MARGIN * 2;
    const accent = getComputedStyle(node).color;
    const start = performance.now();
    panel.style.opacity = "0";
    node.hidden = false;
    const paint = (now: number) => {
      const time = clamp((now - start) / 430);
      const ease = time * time * (3 - 2 * time);
      if (time >= 1) {
        finish(to);
        return;
      }
      const value = from + (to - from) * ease;
      visual.current = value;
      paintMenuFracture(context, raster, value, accent);
      raf.current = requestAnimationFrame(paint);
    };
    raf.current = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf.current);
  }, [open, reduced]);

  function choose(index: number) {
    const choice = options[index];
    if (!choice) {
      return;
    }
    setSelected(index);
    setHighlight(index);
    setOpen(false);
    onValueChange?.(choice.value);
  }
  function key(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlight(
        (value) =>
          ((open ? value : selected) +
            (event.key === "ArrowDown" ? 1 : -1) +
            options.length) %
          options.length,
      );
      return;
    }
    if (open && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      choose(highlight);
    }
  }
  if (!options.length) {
    return null;
  }
  return (
    <div className={cn("relative w-48", className)} ref={region}>
      <button
        aria-activedescendant={open ? `${id}-${highlight}` : undefined}
        aria-controls={id}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        className="focus-ring state-transition relative z-10 flex min-h-(--sui-control) w-full cursor-pointer items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-foreground text-sm shadow-xs outline-none hover:bg-muted aria-expanded:bg-muted"
        onBlur={() => setOpen(false)}
        onClick={() => {
          setHighlight(selected);
          setOpen(!open);
        }}
        onKeyDown={key}
        ref={trigger}
        role="combobox"
        type="button"
      >
        <span
          aria-hidden="true"
          className="text-muted-foreground before:content-[attr(data-label)]"
          data-label={label}
        />
        <b className="min-w-0 flex-1 truncate font-medium">
          {options[selected]?.label}
        </b>
        <ChevronsUpDown
          aria-hidden="true"
          className="size-3.5 text-muted-foreground"
        />
      </button>
      <div
        aria-hidden={!open}
        aria-label={label}
        className="overlay-surface absolute inset-x-0 top-[calc(100%+0.25rem)] grid rounded-(--sui-panel-radius) border border-border bg-popover p-1 text-popover-foreground"
        id={id}
        inert={!open}
        ref={menu}
        role="listbox"
        style={{ opacity: 0 }}
      >
        {options.map((option, index) => (
          <div
            aria-selected={selected === index}
            className={cn(
              "flex min-h-(--sui-control) pointer-coarse:min-h-(--sui-control-lg) cursor-pointer items-center justify-between rounded-sm px-2.5 text-sm",
              highlight === index && "bg-muted",
            )}
            id={`${id}-${index}`}
            key={option.value}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              choose(index);
              trigger.current?.focus();
            }}
            onPointerMove={() => setHighlight(index)}
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                choose(index);
                trigger.current?.focus();
              }
            }}
            role="option"
          >
            {option.label}
            {selected === index ? (
              <Check aria-hidden="true" className="size-3" />
            ) : null}
          </div>
        ))}
      </div>
      <canvas
        inert
        className="pointer-events-none absolute top-[calc(100%-11px)] -left-[15px]"
        hidden
        ref={canvas}
        style={{ color: tone }}
      />
    </div>
  );
}
