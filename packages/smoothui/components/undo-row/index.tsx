"use client";

import { cn } from "@repo/smoothui-utils";
import { FileText, Trash2 } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

const opening = "inset(6px 4px 6px calc(100% - 44px) round 10px)";
const open = "inset(0px 0px 0px calc(0% - 0px) round 12px)";
const membrane = { bounce: 0.035, duration: 0.39, type: "spring" } as const;

export interface UndoFile {
  description: string;
  icon?: ReactNode;
  id: string;
  label: string;
}
export interface UndoRowProps {
  className?: string;
  files: readonly UndoFile[];
  label?: string;
  onRemove?: (file: UndoFile) => void;
  undoMs?: number;
}

export default function UndoRow({
  className,
  files,
  label = "Recent files",
  onRemove,
  undoMs = 3800,
}: UndoRowProps) {
  const [pending, setPending] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const title = useRef<HTMLHeadingElement>(null);
  const keyboardDelete = useRef<string | null>(null);
  const visible = files.filter((file) => !removed.includes(file.id));
  const reduced = useReducedMotion();
  const transition = reduced ? DURATION_INSTANT : membrane;

  useEffect(() => {
    const active = timers.current;
    return () => {
      for (const timer of active.values()) {
        clearTimeout(timer);
      }
    };
  }, []);
  const queue = (file: UndoFile, keyboard: boolean) => {
    if (timers.current.has(file.id)) {
      return;
    }
    if (keyboard) {
      keyboardDelete.current = file.id;
    }
    setPending((before) => [...before, file.id]);
    const timer = setTimeout(() => {
      if (
        document.activeElement
          ?.closest("[data-undo-pending]")
          ?.getAttribute("data-undo-pending") === file.id
      ) {
        title.current?.focus();
      }
      setRemoved((before) => [...before, file.id]);
      setPending((before) => before.filter((id) => id !== file.id));
      timers.current.delete(file.id);
      onRemove?.(file);
    }, undoMs);
    timers.current.set(file.id, timer);
  };
  const undo = (id: string) => {
    if (!timers.current.has(id)) {
      return;
    }
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setPending((before) => before.filter((entry) => entry !== id));
    title.current?.focus();
  };
  return (
    <LayoutGroup>
      <section
        className={cn(
          "relative isolate w-full max-w-[23rem] p-3 text-foreground",
          className,
        )}
        aria-label={label}
      >
        <motion.div
          aria-hidden="true"
          layout={!reduced}
          transition={transition}
          className="pointer-events-none absolute inset-0 -z-10 rounded-2xl border border-border bg-card shadow-sm"
        />
        <motion.h3
          layout={reduced ? false : "position"}
          transition={transition}
          className="focus-ring flex items-center gap-2 rounded-sm px-2 py-1 font-semibold text-sm outline-none"
          ref={title}
          tabIndex={-1}
        >
          {label}
          <motion.span
            aria-live="polite"
            className="font-normal text-muted-foreground tabular-nums"
            key={visible.length}
            initial={reduced ? false : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={transition}
          >
            {visible.length}
          </motion.span>
        </motion.h3>
        <ul className="relative mt-1 grid">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((file) => {
              const queued = pending.includes(file.id);
              return (
                <motion.li
                  animate={{ opacity: 1, scaleY: 1 }}
                  className="group relative min-h-[3.1rem] origin-top rounded-xl text-sm"
                  data-recent-file={file.id}
                  exit={{
                    filter: reduced ? "none" : "blur(2px)",
                    opacity: 0,
                    scaleY: reduced ? 1 : 0.36,
                  }}
                  initial={false}
                  key={file.id}
                  layout={reduced ? false : "position"}
                  transition={transition}
                >
                  <motion.div
                    animate={{
                      filter: queued && !reduced ? "blur(2px)" : "blur(0px)",
                      opacity: queued ? 0.14 : 1,
                    }}
                    initial={false}
                    transition={
                      reduced
                        ? DURATION_INSTANT
                        : { duration: 0.17, ease: EASE_OUT }
                    }
                    className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 group-focus-within:bg-muted group-hover:bg-muted"
                    inert={queued}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground [&_svg]:size-4"
                    >
                      {file.icon ?? <FileText />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-xs">
                        {file.label}
                      </span>
                      <span className="block truncate text-muted-foreground text-xs">
                        {file.description}
                      </span>
                    </span>
                    <button
                      aria-label={`Delete ${file.label}`}
                      className="focus-ring grid size-10 shrink-0 place-items-center rounded-lg text-destructive-ink pointer-fine:opacity-0 outline-none hover:bg-destructive/12 focus-visible:opacity-100 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
                      onClick={(event) => queue(file, event.detail === 0)}
                      type="button"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </button>
                  </motion.div>
                  <AnimatePresence>
                    {queued ? (
                      <motion.div
                        animate={{ clipPath: open, opacity: 1 }}
                        className="overlay-surface absolute inset-0 flex items-center justify-between gap-2 overflow-hidden rounded-xl bg-popover pr-1 pl-3 text-popover-foreground"
                        data-undo-pending={file.id}
                        exit={{
                          clipPath: reduced ? open : opening,
                          opacity: 0,
                        }}
                        initial={
                          reduced ? false : { clipPath: opening, opacity: 0.95 }
                        }
                        transition={transition}
                      >
                        <motion.div
                          className="flex min-w-0 flex-1 items-center gap-2"
                          animate={{ filter: "blur(0px)", opacity: 1, x: 0 }}
                          initial={
                            reduced
                              ? false
                              : { filter: "blur(3px)", opacity: 0, x: 4 }
                          }
                          exit={{
                            filter: reduced ? "none" : "blur(2.5px)",
                            opacity: 0,
                          }}
                          transition={
                            reduced
                              ? DURATION_INSTANT
                              : { delay: 0.095, duration: 0.2, ease: EASE_OUT }
                          }
                        >
                          <span
                            className="min-w-0 flex-1 truncate text-xs"
                            role="status"
                          >
                            {file.label} deleted
                          </span>
                          <button
                            className="focus-ring min-h-10 shrink-0 rounded-lg bg-primary px-2 text-primary-foreground text-xs outline-none hover:bg-muted"
                            onClick={() => undo(file.id)}
                            ref={(element) => {
                              if (
                                element &&
                                keyboardDelete.current === file.id
                              ) {
                                keyboardDelete.current = null;
                                element.focus({ preventScroll: true });
                              }
                            }}
                            type="button"
                          >
                            Undo
                          </button>
                        </motion.div>
                        <Trash2
                          aria-hidden="true"
                          className="mr-1 size-7 shrink-0 rounded-lg bg-destructive/17 p-1.5 text-destructive-ink"
                        />
                        {reduced ? null : (
                          <motion.span
                            aria-hidden="true"
                            animate={{ scaleX: 0 }}
                            initial={{ scaleX: 1 }}
                            className="pointer-events-none absolute inset-x-1 bottom-0 h-px origin-left bg-brand"
                            transition={{
                              duration: undoMs / 1000,
                              ease: [0, 0, 1, 1],
                            }}
                          />
                        )}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {visible.length ? null : (
          <p className="px-2 py-4 text-muted-foreground text-xs">
            No recent files
          </p>
        )}
      </section>
    </LayoutGroup>
  );
}
