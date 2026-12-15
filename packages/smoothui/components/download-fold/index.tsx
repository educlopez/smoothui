"use client";
import { cn } from "@repo/smoothui-utils";
import { ArrowDown, ArrowRight, Check, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef, useState } from "react";
import {
  DURATION_INSTANT,
  EASE_LINEAR,
  SPRING_SNAPPY,
} from "../../lib/animation";

export type DownloadFoldProps = Omit<ComponentPropsWithRef<"a">, "children"> & {
  href: string;
  download: string;
  /** Disable to use the native link for large files. */
  trackProgress?: boolean;
  /** Preview the interaction without requesting a file. */
  preview?: boolean;
};
type Status = "idle" | "transfer" | "saved" | "retry";
const labels = {
  idle: "Download file",
  retry: "Try again",
  saved: "Download started",
  transfer: "Downloading",
};
async function transfer(
  url: string,
  signal: AbortSignal,
  progress: (value: number) => void
) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error("File unavailable");
  }
  if (!response.body) {
    return response.blob();
  }
  const reader = response.body.getReader();
  const size = Number(response.headers.get("Content-Length"));
  const chunks: ArrayBuffer[] = [];
  let received = 0;
  while (true) {
    // biome-ignore lint/performance/noAwaitInLoops: preserve byte order in the response stream
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    received += value.byteLength;
    chunks.push(value.slice().buffer);
    if (size > 0) {
      progress(Math.min(100, Math.round((100 * received) / size)));
    }
  }
  return new Blob(chunks, {
    type: response.headers.get("Content-Type") ?? "application/octet-stream",
  });
}
export default function DownloadFold({
  className,
  onClick,
  download,
  href,
  trackProgress = true,
  preview = false,
  ...props
}: DownloadFoldProps) {
  const reduced = useReducedMotion(),
    controller = useRef<AbortController | null>(null),
    link = useRef<HTMLSpanElement>(null);
  const [status, set] = useState<Status>("idle"),
    [progress, update] = useState<number | null>(null);
  const busy = status === "transfer";
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (status === "saved") {
      const timer = setTimeout(() => set("idle"), 2200);
      return () => clearTimeout(timer);
    }
  }, [status]);
  function cancel() {
    controller.current?.abort();
    controller.current = null;
    set("idle");
    link.current?.querySelector("a")?.focus();
  }
  async function start() {
    const request = new AbortController();
    controller.current = request;
    set("transfer");
    update(null);
    try {
      if (preview) {
        const began = performance.now();
        const tick = () => {
          if (request.signal.aborted) {
            return;
          }
          const value = Math.min(100, (performance.now() - began) / 20);
          update(Math.floor(value));
          if (value < 100) {
            requestAnimationFrame(tick);
          } else {
            controller.current = null;
            set("saved");
          }
        };
        tick();
        return;
      }
      const blob = await transfer(href, request.signal, update);
      if (request.signal.aborted) {
        return;
      }
      const a = document.createElement("a"),
        uri = URL.createObjectURL(blob);
      a.href = uri;
      a.download = download;
      a.click();
      setTimeout(() => URL.revokeObjectURL(uri), 30_000);
      set("saved");
    } catch {
      if (!request.signal.aborted) {
        set("retry");
      }
    } finally {
      if (!preview && controller.current === request) {
        controller.current = null;
      }
    }
  }
  const transition = reduced ? DURATION_INSTANT : SPRING_SNAPPY;
  const completionIcon =
    status === "saved" ? (
      <Check size={13} strokeWidth={3} />
    ) : (
      <ArrowDown size={13} />
    );
  return (
    <span ref={link} className="relative inline-flex flex-col items-center">
      <motion.span
        layout={reduced ? false : "size"}
        transition={transition}
        className="inline-flex"
      >
        <a
          {...props}
          href={href}
          download={download}
          aria-disabled={busy}
          aria-label={props["aria-label"] ?? `Download ${download}`}
          className={cn(
            "focus-ring state-transition relative flex h-[68px] items-center gap-4 rounded-2xl bg-card px-5 text-foreground shadow-sm outline-none ring-1 ring-border hover:bg-muted",
            className
          )}
          onClick={(e) => {
            onClick?.(e);
            if (e.defaultPrevented) {
              return;
            }
            if (busy) {
              e.preventDefault();
              return;
            }
            if (
              !trackProgress ||
              e.ctrlKey ||
              e.metaKey ||
              e.altKey ||
              e.shiftKey ||
              new URL(href, location.href).origin !== location.origin
            ) {
              return;
            }
            e.preventDefault();
            start();
          }}
        >
          <motion.span
            layout={reduced ? false : "position"}
            aria-hidden="true"
            className="relative flex h-10 w-8 shrink-0 flex-col gap-[3px] rounded-md border border-input bg-card px-1.5 pt-2 shadow-sm"
            animate={{ rotate: busy || status === "saved" ? 5 : -4 }}
            transition={transition}
          >
            <span className="h-0.5 rounded-full bg-muted-foreground/60" />
            {["a", "b", "c", "d"].map((k) => (
              <span
                key={k}
                className="h-0.5 rounded-full bg-muted-foreground/20"
              />
            ))}
            <span
              className={cn(
                "absolute -right-3 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-card",
                status === "saved"
                  ? "bg-success text-success-foreground"
                  : "bg-primary text-primary-foreground"
              )}
            >
              {busy ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-5 -rotate-90"
                  style={{
                    color: "oklch(from var(--color-blue) l c calc(h + 36))",
                  }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <circle cx="10" cy="10" r="7" opacity=".16" />
                  <motion.circle
                    cx="10"
                    cy="10"
                    r="7"
                    strokeLinecap="round"
                    initial={false}
                    animate={{
                      pathLength: (progress ?? 24) / 100,
                      rotate: progress === null && !reduced ? 360 : 0,
                    }}
                    transition={{
                      pathLength: { duration: 0 },
                      rotate: {
                        duration: 1,
                        ease: EASE_LINEAR,
                        repeat: Number.POSITIVE_INFINITY,
                      },
                    }}
                  />
                </svg>
              ) : (
                completionIcon
              )}
            </span>
          </motion.span>
          <motion.span
            layout={reduced ? false : "position"}
            role="status"
            className="ml-1 grid font-medium text-sm"
          >
            {status === "saved" ? (
              <>
                <span className="max-w-32 truncate">{download}</span>
                <span className="text-muted-foreground text-xs">
                  {download.split(".").pop()?.toUpperCase()} ·{" "}
                  {preview ? "Complete" : "Download started"}
                </span>
              </>
            ) : (
              labels[status]
            )}
          </motion.span>
          {busy && progress !== null ? (
            <span className="flex min-w-14 justify-center rounded-full bg-muted px-2 py-1 text-xs tabular-nums">
              <motion.span
                key={Math.floor(progress / 10)}
                initial={reduced ? false : { opacity: 0.6, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.09 }}
              >
                {progress}
              </motion.span>
              %
            </span>
          ) : null}
          {status === "saved" ? (
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-full bg-muted"
            >
              <ArrowRight size={16} />
            </span>
          ) : null}
        </a>
      </motion.span>
      {busy ? (
        <button
          className="focus-ring absolute top-full mt-2 flex min-h-10 items-center gap-1 rounded-full bg-muted px-3 text-foreground text-xs outline-none"
          type="button"
          onClick={cancel}
        >
          <X size={12} aria-hidden="true" />
          Cancel
        </button>
      ) : null}
    </span>
  );
}
