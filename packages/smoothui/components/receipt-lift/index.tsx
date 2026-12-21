"use client";

import { cn } from "@repo/smoothui-utils";
import { Aperture, Check, ScanLine } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";
import { Prism, RELEASE_MS, SCAN_MS } from "./prism";

export interface ReceiptExpense {
  date: string;
  lines: readonly { label: string; value: string }[];
  total: string;
  vendor: string;
}

export interface ReceiptLiftProps {
  className?: string;
  onSave?: (expense: ReceiptExpense) => void;
  onScan?: (signal: AbortSignal) => Promise<ReceiptExpense>;
  receipt: ReceiptExpense;
  receiptImage?: string;
}

type Phase = "frame" | "scan" | "reveal" | "expense";

export default function ReceiptLift({
  receipt,
  receiptImage,
  onScan,
  onSave,
  className,
}: ReceiptLiftProps) {
  const [phase, setPhase] = useState<Phase>("frame");
  const [transferred, setTransferred] = useState(false);
  const [expense, setExpense] = useState(receipt);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const shutter = useRef<HTMLButtonElement>(null);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const pending = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = useReducedMotion();
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.3, ease: EASE_OUT };
  const expose = (phase === "reveal" && transferred) || phase === "expense";
  const scanStatus = phase === "scan" ? "Reading receipt" : "";
  const statusText = error
    ? "Could not scan this receipt. Try again."
    : scanStatus;

  useEffect(
    () => () => {
      pending.current?.abort();
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (phase === "expense") {
      formHeading.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const capture = async () => {
    if (pending.current || phase !== "frame") {
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setError(false);
    setPhase("scan");
    const sweep = reduced ? 0 : SCAN_MS;
    const started = Date.now();
    try {
      const result = await (onScan?.(controller.signal) ??
        Promise.resolve(receipt));
      if (controller.signal.aborted) {
        return;
      }
      timer.current = setTimeout(
        () => {
          if (controller.signal.aborted) {
            return;
          }
          setExpense(result);
          setPhase(reduced ? "expense" : "reveal");
          pending.current = null;
          if (!reduced) {
            timer.current = setTimeout(() => {
              setTransferred(true);
              timer.current = setTimeout(
                () => setPhase("expense"),
                RELEASE_MS * 0.48,
              );
            }, RELEASE_MS * 0.52);
          }
        },
        Math.max(0, sweep - (Date.now() - started)),
      );
    } catch {
      if (!controller.signal.aborted) {
        pending.current = null;
        setError(true);
        setPhase("frame");
        shutter.current?.focus();
      }
    }
  };

  return (
    <section
      aria-label="Receipt scanner"
      className={cn(
        "relative flex w-full max-w-[20rem] flex-col overflow-hidden rounded-3xl border border-border bg-card p-4",
        className,
      )}
      data-receipt-lift={phase}
    >
      <div className="mb-3 flex items-center gap-2 text-muted-foreground text-xs">
        <ScanLine aria-hidden="true" className="size-3.5" />
        {expose ? "Expense details" : "Scan receipt"}
      </div>
      <div className="relative grid min-h-[16.25rem] place-items-center overflow-hidden rounded-2xl bg-[color-mix(in_srgb,black_91%,var(--color-brand))]">
        <AnimatePresence initial={false} mode="popLayout">
          {expose ? (
            <motion.section
              animate={{ opacity: 1, scale: 1 }}
              className="w-full self-stretch rounded-xl bg-card p-4"
              initial={reduced ? false : { opacity: 0, scale: 0.97 }}
              key="form"
              transition={transition}
            >
              <h3
                className="focus-ring rounded-sm font-semibold text-sm outline-none"
                ref={formHeading}
                tabIndex={-1}
              >
                {expense.vendor}
              </h3>
              <div className="mb-2 text-muted-foreground text-xs">
                {expense.date}
              </div>
              <div className="divide-y divide-border">
                {expense.lines.map((line) => (
                  <div
                    className="flex justify-between py-2 text-xs"
                    key={line.label}
                  >
                    <span>{line.label}</span>
                    <span className="tabular-nums">{line.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between border-border border-t pt-2 font-semibold text-xs">
                <span>Total</span>
                <span>{expense.total}</span>
              </div>
            </motion.section>
          ) : (
            <motion.article
              aria-label="Receipt in viewfinder"
              animate={{ opacity: 1, scale: 1 }}
              className="relative h-52 w-[46%] overflow-hidden border border-border bg-on-brand p-3 font-mono text-[0.6rem] text-[color-mix(in_srgb,black_89%,var(--color-brand))] shadow-lg [clip-path:polygon(0_0,100%_0,100%_98%,96%_100%,92%_98%,88%_100%,84%_98%,80%_100%,76%_98%,72%_100%,68%_98%,64%_100%,60%_98%,56%_100%,52%_98%,48%_100%,44%_98%,40%_100%,36%_98%,32%_100%,28%_98%,24%_100%,20%_98%,16%_100%,12%_98%,8%_100%,4%_98%,0_100%)]"
              exit={{ opacity: 0, scale: 0.97 }}
              key="paper"
              transition={transition}
            >
              <div className="mb-1 text-center font-bold text-xs">
                {receipt.vendor}
              </div>
              <div className="text-center text-muted-foreground">
                {receipt.date}
              </div>
              <div className="my-2 grid gap-1 border-border border-y border-dashed py-2">
                {receipt.lines.map((line) => (
                  <div className="flex justify-between gap-2" key={line.label}>
                    <span>{line.label}</span>
                    <span>{line.value}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between gap-2 font-semibold">
                <span>Total</span>
                <span>{receipt.total}</span>
              </div>
              <div
                aria-hidden="true"
                className="mx-auto mt-3 h-3 w-20 opacity-55 [background:repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_3px,currentColor_3px_5px,transparent_5px_7px)]"
              />
              {receiptImage ? (
                <img
                  alt=""
                  className="absolute inset-0 size-full object-fill"
                  height={250}
                  width={280}
                  src={receiptImage}
                />
              ) : null}
            </motion.article>
          )}
        </AnimatePresence>
        {!reduced && phase === "scan" ? <Prism phase="scan" /> : null}
        {!reduced && phase === "reveal" ? <Prism phase="reveal" /> : null}
      </div>
      <div className="mt-3 flex min-h-12 items-center justify-center">
        {expose ? (
          <button
            className="focus-ring state-transition flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground text-xs outline-none hover:bg-muted"
            disabled={saved || phase !== "expense"}
            onClick={() => {
              onSave?.(expense);
              setSaved(true);
            }}
            type="button"
          >
            {saved ? <Check aria-hidden="true" className="size-4" /> : null}
            {saved ? "Expense added" : "Add expense"}
          </button>
        ) : (
          <button
            aria-label="Scan receipt"
            className="focus-ring state-transition grid size-11 place-items-center rounded-full border border-input bg-card outline-none enabled:hover:bg-muted disabled:opacity-50"
            disabled={phase !== "frame"}
            onClick={capture}
            ref={shutter}
            type="button"
          >
            <Aperture aria-hidden="true" className="size-5" />
          </button>
        )}
      </div>
      <span
        className={
          error ? "text-center text-destructive-ink text-xs" : "sr-only"
        }
        role="status"
      >
        {statusText}
      </span>
    </section>
  );
}
