"use client";

import { cn } from "@repo/smoothui-utils";
import { ChevronLeft, FileText } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface CascadeFolder {
  children?: readonly CascadeFolder[];
  files?: readonly string[];
  name: string;
}
export interface FolderCascadeProps {
  className?: string;
  file: string;
  folder: CascadeFolder;
  onMove?: (path: readonly string[]) => void;
  wallpaper?: ReactNode;
}

function FolderStock({ className }: { className?: string }) {
  const back = useId();
  const front = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 120 100"
      fill="none"
    >
      <defs>
        <linearGradient id={back} x2="0" y2="1">
          <stop stopColor="color-mix(in oklch, var(--color-brand) 72%, var(--color-on-brand))" />
          <stop offset="1" stopColor="var(--color-brand)" />
        </linearGradient>
        <linearGradient id={front} x2="0" y2="1">
          <stop stopColor="color-mix(in oklch, var(--color-brand) 48%, var(--color-on-brand))" />
          <stop
            offset="1"
            stopColor="color-mix(in oklch, var(--color-brand) 82%, var(--color-on-brand))"
          />
        </linearGradient>
      </defs>
      <path
        d="M6 15a7 7 0 0 1 7-7h27.5a6 6 0 0 1 4.6 2.2L49 15h58a7 7 0 0 1 7 7v63a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7Z"
        fill={`url(#${back})`}
      />
      <rect
        x="4"
        y="34"
        width="112"
        height="58"
        rx="7"
        fill={`url(#${front})`}
      />
      <path
        d="M11 34.6h98"
        stroke="var(--color-on-brand)"
        strokeOpacity=".7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function FolderCascade({
  className,
  file,
  folder,
  onMove,
  wallpaper,
}: FolderCascadeProps) {
  const reduced = useReducedMotion();
  const surface = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLButtonElement>(null);
  const held = useRef<{ id: number; x: number; y: number } | null>(null);
  const pending = useRef<{ key: string; timer: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState<readonly number[] | null>(null);
  const [path, setPath] = useState<readonly string[]>([]);
  const menuRef = useRef<readonly number[] | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const levels = [folder];
  for (const index of menu ?? []) {
    const next = levels.at(-1)?.children?.[index];
    if (next) {
      levels.push(next);
    }
  }
  function show(next: readonly number[] | null) {
    menuRef.current = next;
    setMenu(next);
  }
  function clearHover() {
    window.clearTimeout(pending.current?.timer);
    pending.current = null;
  }
  useEffect(() => () => window.clearTimeout(pending.current?.timer), []);
  function finish(targetPath?: readonly string[]) {
    clearHover();
    held.current = null;
    setDragging(false);
    show(null);
    if (targetPath) {
      setPath(targetPath);
      onMove?.(targetPath);
    }
  }
  function destination(indices: readonly number[]) {
    let current = folder;
    const names = [current.name];
    for (const index of indices) {
      const match = current.children?.[index];
      if (!match) {
        break;
      }
      names.push(match.name);
      current = match;
    }
    return names;
  }
  function queue(indices: readonly number[]) {
    const key = indices.join(".");
    if (pending.current?.key === key || menuRef.current?.join(".") === key) {
      return;
    }
    clearHover();
    pending.current = {
      key,
      timer: window.setTimeout(() => show(indices), 205),
    };
  }
  function hover(clientX: number, clientY: number) {
    if (!surface.current) {
      return;
    }
    const el = document
      .elementFromPoint(clientX, clientY)
      ?.closest<HTMLElement>("[data-folder-path]");
    return el && surface.current.contains(el)
      ? el.dataset.folderPath
      : undefined;
  }
  function parse(value: string) {
    return value === "root" ? [] : value.split(".").map(Number);
  }

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: Escape is delegated from the descendant folder buttons.
    // biome-ignore lint/a11y/noStaticElementInteractions: The wrapper has no action or tab stop of its own.
    <div
      className={cn(
        "relative h-[18rem] w-full max-w-[43rem] overflow-hidden rounded-xl border border-border bg-muted/40",
        className,
      )}
      ref={surface}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu !== null) {
          finish();
          source.current?.focus();
        }
      }}
    >
      {wallpaper ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [&_img]:object-cover"
        >
          {wallpaper}
        </div>
      ) : null}
      <div
        className="absolute inset-0 bg-linear-to-br from-card/10 to-background/60"
        aria-hidden="true"
      />
      <button
        aria-expanded={menu !== null}
        aria-label={`Open ${folder.name}`}
        className="focus-ring absolute top-6 right-3 z-10 grid size-14 place-items-center rounded-lg px-1 text-[10px] text-foreground outline-none hover:bg-primary"
        data-folder-path="root"
        onClick={() => show(menu === null ? [] : null)}
        type="button"
      >
        <FolderStock className="h-9 w-11 drop-shadow-sm" />
        <span className="max-w-full truncate">{folder.name}</span>
      </button>
      {path.length ? null : (
        <button
          aria-label={`Move ${file}`}
          className={cn(
            "focus-ring absolute top-29 right-3 flex w-20 touch-none select-none flex-col items-center rounded-lg p-2 text-center text-[10px] text-foreground outline-none hover:bg-primary",
            dragging && "opacity-25",
          )}
          onClick={(event) => {
            if (!event.detail) {
              show([]);
            }
          }}
          onLostPointerCapture={() => {
            if (held.current) {
              finish();
            }
          }}
          onPointerCancel={() => finish()}
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) {
              return;
            }
            event.currentTarget.setPointerCapture(event.pointerId);
            held.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
          }}
          onPointerMove={(event) => {
            const gesture = held.current;
            if (gesture?.id !== event.pointerId) {
              return;
            }
            if (
              Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) <
                5 &&
              !dragging
            ) {
              return;
            }
            const bounds = surface.current?.getBoundingClientRect();
            if (!bounds) {
              return;
            }
            setDragging(true);
            x.set(event.clientX - bounds.left);
            y.set(event.clientY - bounds.top);
            const target = hover(event.clientX, event.clientY);
            if (target === undefined) {
              clearHover();
            } else {
              queue(parse(target));
            }
          }}
          onPointerUp={(event) => {
            if (held.current?.id !== event.pointerId) {
              return;
            }
            const target = hover(event.clientX, event.clientY);
            finish(
              dragging && target !== undefined
                ? destination(parse(target))
                : undefined,
            );
          }}
          ref={source}
          type="button"
        >
          <FileText
            aria-hidden="true"
            className="mb-1 size-8 text-foreground"
          />
          <span className="max-w-full truncate">{file}</span>
        </button>
      )}
      <div className="pointer-events-none absolute inset-x-2 top-7 right-[4.25rem] z-20 flex flex-row-reverse items-start gap-0.5">
        <AnimatePresence initial={false}>
          {menu === null
            ? null
            : levels.map((level, depth) => {
                const prefix = menu.slice(0, depth);
                const selected = menu[depth];
                return (
                  <motion.div
                    animate={{ opacity: 1, x: 0 }}
                    className="overlay-surface pointer-events-auto w-[calc(25%-2px)] min-w-0 shrink-0 rounded-lg bg-popover p-0.5 text-popover-foreground"
                    data-folder-level={depth}
                    exit={{ opacity: 0, x: reduced ? 0 : 5 }}
                    initial={reduced ? false : { opacity: 0, x: 7 }}
                    key={destination(prefix).join("/")}
                    style={{ marginTop: depth * 14 }}
                    transition={
                      reduced
                        ? DURATION_INSTANT
                        : { duration: 0.19, ease: EASE_OUT }
                    }
                  >
                    <div className="truncate px-1.5 py-1 font-semibold text-[9px] text-muted-foreground">
                      {level.name}
                    </div>
                    {level.children?.map((child, index) => {
                      const indices = [...prefix, index];
                      return (
                        <button
                          aria-expanded={
                            Boolean(
                              child.children?.length || child.files?.length,
                            ) && selected === index
                          }
                          className={cn(
                            "focus-ring flex min-h-7 w-full min-w-0 items-center gap-0.5 rounded px-1 text-left text-[10px] outline-none hover:bg-primary",
                            selected === index &&
                              "bg-primary text-primary-foreground",
                          )}
                          data-folder-path={indices.join(".")}
                          key={child.name}
                          onClick={() => show(indices)}
                          onFocus={() => {
                            if (
                              !dragging &&
                              selected !== undefined &&
                              selected !== index
                            ) {
                              show(prefix);
                            }
                          }}
                          type="button"
                        >
                          <ChevronLeft
                            aria-hidden="true"
                            className="hidden size-2 shrink-0 sm:block"
                          />
                          <FolderStock className="hidden h-3 w-3.5 shrink-0 sm:block" />
                          <span className="truncate" title={child.name}>
                            {child.name}
                          </span>
                        </button>
                      );
                    })}
                    {level.files?.map((name) => (
                      <div
                        data-folder-path={prefix.join(".") || "root"}
                        className="truncate px-1.5 py-1 text-[9px]"
                        key={name}
                      >
                        {name}
                      </div>
                    ))}
                    {dragging || path.length ? null : (
                      <button
                        className="focus-ring min-h-8 w-full truncate rounded px-1 text-left text-[9px] text-accent-foreground outline-none hover:bg-accent"
                        onClick={() => finish(destination(prefix))}
                        type="button"
                      >
                        Move here
                      </button>
                    )}
                  </motion.div>
                );
              })}
        </AnimatePresence>
      </div>
      {dragging ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-30"
          style={{ x, y }}
        >
          <div className="relative -translate-x-1/2 -translate-y-2/3 text-center drop-shadow-lg">
            <FileText className="mx-auto size-9 fill-card text-foreground" />
            <span className="rounded-sm bg-primary px-1 text-[9px] text-foreground">
              {file}
            </span>
          </div>
        </motion.div>
      ) : null}
      <p
        className="absolute right-4 bottom-4 left-4 text-muted-foreground text-xs"
        role="status"
      >
        {path.length ? `${file} moved to ${path.join(" / ")}` : ""}
      </p>
    </div>
  );
}
