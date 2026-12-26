"use client";

import { cn } from "@repo/smoothui-utils";
import { FileText, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface FillAttachment {
  id: string;
  name: string;
  progress: number;
  status?: "uploading" | "ready" | "error";
  thumbnail?: ReactNode;
}

export interface AttachmentFillProps {
  attachments: readonly FillAttachment[];
  className?: string;
  onRemove?: (attachment: FillAttachment) => void;
}

const normalize = (degree: number) =>
  Number.isFinite(degree) ? Math.min(1, Math.max(0, degree)) : 0;

export default function AttachmentFill({
  attachments,
  className,
  onRemove,
}: AttachmentFillProps) {
  const reduced = useReducedMotion();
  const focusTarget = useRef<string | null>(null);
  const items = useRef(new Map<string, HTMLButtonElement>());
  const strip = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const target = focusTarget.current;
    if (target === null) {
      return;
    }
    focusTarget.current = null;
    const next = attachments.find((item) => item.id === target);
    const element = next ? items.current.get(next.id) : strip.current;
    element?.focus({ preventScroll: true });
  }, [attachments]);
  return (
    <ul
      aria-label="Attachments"
      className={cn(
        "focus-ring flex min-h-0 flex-wrap gap-2 rounded-xl outline-none",
        className,
      )}
      ref={strip}
      tabIndex={-1}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {attachments.map((item, index) => {
          const progress = normalize(item.progress);
          const status =
            item.status ?? (progress === 1 ? "ready" : "uploading");
          const amount = status === "ready" ? 1 : progress;
          const percent = Math.round(amount * 100);
          const isImageUpload =
            Boolean(item.thumbnail) && status === "uploading";
          const inkOpacity = isImageUpload
            ? { photo: 0.65 + amount * 0.35, wash: 0.53 + amount * 0.34 }
            : { photo: 1, wash: 1 };
          const fillTransition = reduced
            ? DURATION_INSTANT
            : { duration: 0.14, ease: EASE_OUT };
          const terminalLabel =
            status === "error" ? "Upload failed" : "Uploaded";
          const note =
            status === "uploading" ? `Uploading, ${percent}%` : terminalLabel;
          const shape =
            "absolute inset-0 grid place-items-center overflow-hidden rounded-xl [&_img]:size-full [&_img]:object-cover";
          return (
            <motion.li
              className="group relative size-[3.5rem] shrink-0"
              data-attachment-state={status}
              key={item.id}
              initial={reduced ? false : { opacity: 0, scale: 0.95, y: 5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{
                opacity: 0,
                scale: reduced ? 1 : 0.94,
                y: reduced ? 0 : -5,
              }}
              layout={reduced ? false : "position"}
              transition={
                reduced ? DURATION_INSTANT : { duration: 0.23, ease: EASE_OUT }
              }
            >
              <span className="sr-only">
                {item.name}, {note}
              </span>
              <motion.div
                aria-hidden="true"
                data-attachment-wash=""
                animate={{ opacity: inkOpacity.wash }}
                initial={false}
                transition={fillTransition}
                className={cn(
                  shape,
                  "border border-border bg-muted text-muted-foreground grayscale",
                )}
              >
                {item.thumbnail ?? <FileText className="size-5" />}
              </motion.div>
              <motion.div
                aria-hidden="true"
                className={cn(
                  shape,
                  item.thumbnail ? "bg-muted" : "bg-success/18 text-green-ink",
                  status === "error" &&
                    "bg-destructive/15 text-destructive-ink",
                )}
                data-attachment-color=""
                animate={{
                  clipPath: `inset(${(1 - amount) * 100}% 0 0 0)`,
                  opacity: inkOpacity.photo,
                }}
                initial={false}
                transition={fillTransition}
              >
                {item.thumbnail ?? <FileText className="size-5" />}
              </motion.div>
              {isImageUpload ? (
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
                  aria-hidden="true"
                >
                  <motion.div
                    animate={{ y: `${(1 - amount) * 100}%` }}
                    className="absolute inset-0 border-brand border-t-2"
                    initial={false}
                    transition={fillTransition}
                  />
                </div>
              ) : null}
              {status === "uploading" ? (
                <div
                  role="progressbar"
                  aria-label={`Uploading ${item.name}`}
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="absolute bottom-1.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-card/95 px-1.5 text-center font-medium text-[9px] text-foreground tabular-nums shadow-sm"
                >
                  {percent}%
                </div>
              ) : null}
              {status === "error" ? (
                <span
                  className="absolute inset-x-1 bottom-1 truncate rounded bg-card/90 text-center text-[8px] text-destructive-ink"
                  aria-hidden="true"
                >
                  Failed
                </span>
              ) : null}
              {onRemove ? (
                <button
                  aria-label={`Remove ${item.name}`}
                  className="focus-ring state-transition absolute -top-2 -right-2 z-20 grid size-8 place-items-center rounded-full text-foreground pointer-fine:opacity-0 outline-none before:absolute before:inset-[-4px] before:content-[''] pointer-fine:focus:opacity-100 pointer-fine:group-hover:opacity-100"
                  onClick={(event) => {
                    if (event.detail === 0) {
                      focusTarget.current =
                        attachments[index + 1]?.id ??
                        attachments[index - 1]?.id ??
                        "";
                    }
                    onRemove(item);
                  }}
                  ref={(button) => {
                    if (button) {
                      items.current.set(item.id, button);
                    } else {
                      items.current.delete(item.id);
                    }
                  }}
                  type="button"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-foreground text-background">
                    <X aria-hidden="true" className="size-3" />
                  </span>
                </button>
              ) : null}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
