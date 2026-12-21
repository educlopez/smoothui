"use client";

import { cn } from "@repo/smoothui-utils";
import { Check, Tag } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export interface DriftVoucher {
  code: string;
  saving: number;
}

export interface VoucherDriftProps {
  className?: string;
  currency?: string;
  onApply?: (voucher: DriftVoucher) => void;
  total: number;
  vouchers: readonly DriftVoucher[];
}

interface Grain {
  ink: string;
  noise: number;
  size: number;
  x: number;
  y: number;
}

const noise = (i: number) => {
  const x = Math.sin(i * 42.39 + 0.81) * 43_758.54;
  return x - Math.floor(x);
};
const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a +
  3 * (1 - t) ** 2 * t * b +
  3 * (1 - t) * t ** 2 * c +
  t ** 3 * d;

export default function VoucherDrift({
  total,
  vouchers,
  currency = "EUR",
  onApply,
  className,
}: VoucherDriftProps) {
  const stage = useRef<HTMLElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef(0);
  const [picked, setPicked] = useState<DriftVoucher | null>(null);
  const [landed, setLanded] = useState(false);
  const reduced = useReducedMotion();
  const money = new Intl.NumberFormat("en-GB", { currency, style: "currency" });
  const transition = reduced
    ? DURATION_INSTANT
    : { duration: 0.27, ease: EASE_OUT };
  useEffect(() => () => cancelAnimationFrame(running.current), []);

  const apply = (coupon: DriftVoucher, button: HTMLButtonElement) => {
    if (running.current || picked) {
      return;
    }
    setPicked(coupon);
    const el = canvas.current;
    const context = el?.getContext("2d");
    const box = stage.current?.getBoundingClientRect();
    const destination = target.current?.getBoundingClientRect();
    const commit = () => {
      running.current = 0;
      setLanded(true);
      onApply?.(coupon);
    };
    if (reduced || !(box && el && context && destination)) {
      commit();
      return;
    }
    const source = button.getBoundingClientRect();
    const endX = destination.left - box.left + destination.width * 0.55;
    const endY = destination.top - box.top + destination.height * 0.5;
    const startX = source.left - box.left;
    const startY = source.top - box.top;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(box.width * ratio);
    el.height = Math.round(box.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const pigments = [
      "oklch(0.78 0.19 322)",
      "oklch(0.71 0.22 291)",
      "oklch(0.78 0.17 218)",
      "oklch(0.86 0.16 166)",
      "oklch(0.86 0.14 95)",
    ];
    const grains: Grain[] = Array.from({ length: 560 }, (_, i) => {
      const px = noise(i * 5 + 1);
      const py = noise(i * 5 + 2);
      const swatch = Math.floor(
        ((px * 0.78 + py * 0.24) % 1) * pigments.length,
      );
      return {
        ink: pigments[swatch],
        noise: noise(i * 5 + 3),
        size: 0.65 + noise(i * 5 + 4) * 1.65,
        x: startX + px * source.width,
        y: startY + py * source.height,
      };
    });
    const started = performance.now();
    const draw = (timestamp: number) => {
      const elapsed = timestamp - started;
      context.clearRect(0, 0, box.width, box.height);
      if (elapsed >= 1120) {
        commit();
        return;
      }
      for (const grain of grains) {
        const t = Math.max(
          0,
          Math.min(
            1,
            (elapsed - (grain.x - startX) * 2.45 - grain.noise * 120) / 760,
          ),
        );
        if (t >= 1) {
          continue;
        }
        const jitter =
          Math.sin(t * 18 + grain.noise * 24) *
          (1 - t) *
          (3 + grain.noise * 12);
        context.globalAlpha = (1 - t ** 3) * (0.32 + grain.noise * 0.65);
        context.fillStyle = grain.ink;
        context.fillRect(
          cubic(grain.x, grain.x + 123, endX + 109, endX, t) + jitter,
          cubic(grain.y, grain.y + 46, endY + 13, endY, t),
          grain.size,
          grain.size,
        );
      }
      context.globalAlpha = 1;
      running.current = requestAnimationFrame(draw);
    };
    running.current = requestAnimationFrame(draw);
  };

  const flight = picked ? "in-flight" : "ready";
  return (
    <section
      aria-label="Apply a coupon"
      className={cn(
        "relative w-full max-w-[23rem] overflow-hidden rounded-3xl border border-border bg-card p-5",
        className,
      )}
      data-voucher-drift={landed ? "applied" : flight}
      ref={stage}
    >
      <div className="mb-2 flex items-center gap-1.5 font-semibold text-sm">
        <Tag aria-hidden="true" className="size-4 text-muted-foreground" />
        Coupons
      </div>
      <div className="relative min-h-11">
        <AnimatePresence initial={false}>
          {landed && picked ? (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex min-h-10 items-center gap-2 rounded-xl border border-border bg-muted/50 px-2.5 font-medium text-xs"
              initial={reduced ? false : { opacity: 0, y: 5 }}
              key="result"
              role="status"
              transition={transition}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success/20 text-success-foreground">
                <Check
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2.6}
                />
              </span>
              {picked.code} applied
            </motion.div>
          ) : (
            <motion.div
              className="flex flex-wrap gap-1.5"
              exit={{ opacity: 0 }}
              key="vouchers"
              transition={transition}
            >
              {vouchers.map((coupon) => (
                <button
                  className={cn(
                    "focus-ring min-h-10 rounded-lg border border-brand/25 px-2.5 font-mono font-semibold text-foreground text-xs outline-none [background:linear-gradient(112deg,color-mix(in_srgb,var(--color-brand)_29%,var(--color-card)),color-mix(in_srgb,var(--color-info)_22%,var(--color-card))_38%,color-mix(in_srgb,var(--color-success)_25%,var(--color-card))_64%,color-mix(in_srgb,var(--color-brand)_28%,var(--color-card)))] enabled:hover:brightness-110",
                    picked?.code === coupon.code &&
                      "pointer-events-none opacity-0",
                  )}
                  data-voucher-coupon={coupon.code}
                  disabled={!!picked}
                  key={coupon.code}
                  onClick={(event) => apply(coupon, event.currentTarget)}
                  type="button"
                >
                  {coupon.code}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="my-4 space-y-3 border-border border-y py-3 text-xs">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{money.format(total)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>Standard delivery</span>
          <span>Free</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-6">
        <div className="text-muted-foreground text-xs">Total</div>
        <div
          className="relative grid font-semibold text-lg tabular-nums tracking-tight"
          ref={target}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -7 }}
              initial={reduced ? false : { opacity: 0, y: 7 }}
              key={landed ? "lower" : "full"}
              transition={transition}
            >
              {money.format(
                Math.max(0, total - (landed ? (picked?.saving ?? 0) : 0)),
              )}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
      <canvas
        className="pointer-events-none absolute inset-0 z-10 size-full"
        ref={canvas}
      />
    </section>
  );
}
