"use client";

import { cn } from "@repo/smoothui-utils";
import { X } from "lucide-react";
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_IN_OUT } from "../../lib/animation";

export interface FoldToastItem {
  action?: { label: string; onClick: () => void };
  description: ReactNode;
  id: string;
  title: string;
}
export interface FoldToastStackProps {
  className?: string;
  items: readonly FoldToastItem[];
  onDismiss?: (id: string) => void;
}

function FoldCard({
  active,
  children,
  ...props
}: HTMLMotionProps<"article"> & { active: boolean }) {
  const present = useIsPresent();
  const interactive = present && active;
  return (
    <motion.article
      {...props}
      aria-hidden={!present}
      data-fold-toast={interactive ? "front" : "back"}
      inert={!present}
    >
      {children}
    </motion.article>
  );
}

export function FoldToastStack({
  className,
  items,
  onDismiss,
}: FoldToastStackProps) {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState(0);
  const [peek, setPeek] = useState<string>();
  const frontCard = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);
  const count = items.length;
  const front = count === 0 ? 0 : offset % count;
  useEffect(() => {
    if (shouldFocus.current) {
      shouldFocus.current = false;
      (frontCard.current ?? stack.current)?.focus({ preventScroll: true });
    }
  }, [front, count]);
  return (
    <div
      aria-label="Notification queue"
      className={cn(
        "focus-ring relative min-h-40 w-full max-w-[19rem] rounded-xl pt-6 outline-none [perspective:600px]",
        className,
      )}
      ref={stack}
      role="group"
      tabIndex={-1}
    >
      {count === 0 ? (
        <p className="p-3 text-muted-foreground text-sm" role="status">
          No notifications
        </p>
      ) : null}
      <AnimatePresence initial={false}>
        {items.map((item, index) => {
          const order = (index - front + count) % count;
          const active = order === 0;
          const revealed = order === 1 && peek === item.id;
          return (
            <FoldCard
              active={active}
              animate={{
                opacity: order < 3 ? 1 : 0,
                rotateX: active || reduced ? 0 : -12,
                scale: active || reduced ? 1 : 1 - order * 0.055,
                y: -Math.min(3, order) * 12 - (revealed ? 24 : 0),
              }}
              className="absolute inset-x-0 top-6 origin-top overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-sm"
              exit={{
                opacity: 0,
                rotateX: reduced ? 0 : -25,
                y: reduced ? 0 : -11,
              }}
              initial={false}
              key={item.id}
              style={{ zIndex: count - order }}
              transition={
                reduced
                  ? DURATION_INSTANT
                  : { duration: 0.29, ease: EASE_IN_OUT }
              }
            >
              {order === 1 ? (
                <button
                  aria-label={`Bring ${item.title} to front`}
                  className={cn(
                    "focus-ring absolute inset-x-0 top-0 z-10 cursor-pointer rounded-t-xl outline-none",
                    revealed ? "h-9" : "h-3",
                  )}
                  data-toast-peek=""
                  onBlur={() => setPeek(undefined)}
                  onClick={(event) => {
                    shouldFocus.current = event.detail === 0;
                    setPeek(undefined);
                    setOffset(index);
                  }}
                  onFocus={() => setPeek(item.id)}
                  onPointerEnter={() => setPeek(item.id)}
                  onPointerLeave={() => setPeek(undefined)}
                  type="button"
                />
              ) : null}
              <div
                aria-hidden={!active}
                inert={!active}
                ref={active ? frontCard : undefined}
                tabIndex={active ? -1 : undefined}
              >
                <div className="flex min-h-9 items-center justify-between gap-1 px-3 pt-1.5">
                  <p className="truncate font-semibold text-sm">{item.title}</p>
                  <div className="flex items-center">
                    {active && onDismiss ? (
                      <button
                        aria-label={`Dismiss ${item.title}`}
                        className="focus-ring state-transition grid size-10 place-items-center rounded-lg outline-none hover:bg-muted"
                        onClick={(event) => {
                          shouldFocus.current = event.detail === 0;
                          setOffset(front);
                          onDismiss(item.id);
                        }}
                        type="button"
                      >
                        <X aria-hidden="true" size={14} />
                      </button>
                    ) : null}
                  </div>
                </div>
                <motion.div
                  animate={{
                    opacity: active ? 1 : 0,
                    scaleY: active || reduced ? 1 : 0.14,
                  }}
                  className="origin-top px-3 pb-3"
                  initial={false}
                  transition={
                    reduced
                      ? DURATION_INSTANT
                      : { duration: 0.27, ease: EASE_IN_OUT }
                  }
                >
                  <div className="text-muted-foreground text-xs leading-relaxed">
                    {item.description}
                  </div>
                  {item.action ? (
                    <button
                      className="focus-ring state-transition mt-2 min-h-9 w-full rounded-lg bg-foreground px-3 text-background text-xs outline-none hover:opacity-85"
                      onClick={item.action.onClick}
                      type="button"
                    >
                      {item.action.label}
                    </button>
                  ) : null}
                </motion.div>
              </div>
            </FoldCard>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
