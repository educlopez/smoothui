"use client";

import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type ReactNode, useId, useLayoutEffect, useState } from "react";
import { EASE_OUT } from "../../lib/animation";

export interface CertificateStackProps {
  className?: string;
  date: string;
  issuer: string;
  name: string;
  note?: string;
  portrait?: ReactNode;
  replayKey?: number;
  title?: string;
}

export default function CertificateStack({
  replayKey = 0,
  ...props
}: CertificateStackProps) {
  return <UnrollingCertificate key={replayKey} {...props} />;
}

function UnrollingCertificate({
  className,
  date,
  issuer,
  name,
  portrait,
  note = "Has completed the creative practice programme.",
  title = "Certificate of Completion",
}: Omit<CertificateStackProps, "replayKey">) {
  const grainId = useId();
  const reduced = useReducedMotion();
  const amount = useMotionValue(0);
  const [settled, setSettled] = useState(false);
  const reveal = useTransform(
    amount,
    (value) => `inset(0 ${100 - 100 * value}% 0 0)`,
  );
  const front = useTransform(amount, (value) => `${100 * value}%`);
  const rollScale = useTransform(
    amount,
    [0, 0.45, 0.85, 1],
    [1.12, 0.98, 0.74, 0.05],
  );
  const rollOpacity = useTransform(amount, [0, 0.055, 0.87, 1], [0, 1, 1, 0]);

  useLayoutEffect(() => {
    amount.jump(reduced ? 1 : 0);
    setSettled(Boolean(reduced));
    if (reduced) {
      return;
    }
    const playback = animate(amount, 1, {
      delay: 0.13,
      duration: 1.08,
      ease: EASE_OUT,
      onComplete: () => setSettled(true),
    });
    return () => playback.stop();
  }, [amount, reduced]);

  return (
    <div
      className={cn(
        "relative isolate w-full max-w-[43rem] overflow-x-clip [--certificate-paper:color-mix(in_oklch,var(--color-card)_87%,var(--color-muted))] [overflow-clip-margin:0.75rem]",
        className,
      )}
      data-certificate-state={settled ? "settled" : "unrolling"}
    >
      <motion.article
        className="relative min-h-64 overflow-hidden rounded-sm border border-foreground/10 bg-[var(--certificate-paper)] px-[clamp(1.3rem,5vw,3rem)] py-[clamp(1.25rem,4vw,2.4rem)] text-foreground"
        data-certificate-paper=""
        style={{ clipPath: settled ? "none" : reveal }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full opacity-[0.16] mix-blend-multiply dark:mix-blend-soft-light"
        >
          <defs>
            <filter id={grainId}>
              <feTurbulence
                baseFrequency=".67"
                numOctaves="3"
                seed="12"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>
          <rect filter={`url(#${grainId})`} height="100%" width="100%" />
        </svg>
        <p className="font-medium text-[0.66rem] text-muted-foreground uppercase tracking-[0.21em]">
          {issuer}
        </p>
        <h3 className="mt-1 font-serif text-lg">{title}</h3>
        <p className="mt-7 text-muted-foreground text-xs min-[480px]:mt-10">
          Presented to
        </p>
        <p className="mt-1 w-fit max-w-full border-foreground/20 border-b pb-2 font-serif text-[clamp(2rem,6.1vw,4.2rem)] leading-[1.05]">
          {name}
        </p>
        <p className="mt-2 max-w-80 text-muted-foreground text-xs leading-relaxed">
          {note}
        </p>
        <div className="mt-6 flex items-end justify-between gap-5">
          <div className="border-foreground/15 border-t pt-2 text-muted-foreground text-xs tabular-nums">
            {date}
          </div>
          {portrait ? (
            <div className="relative size-14 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/15 [&_img]:size-full [&_img]:object-cover">
              {portrait}
            </div>
          ) : null}
        </div>
      </motion.article>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -inset-y-[1.1%]"
        style={{ x: front }}
      >
        <div className="relative h-full w-[clamp(1.45rem,5.6vw,2.85rem)] -translate-x-1/4">
          <motion.div
            className="absolute inset-0 origin-left rounded-[17%/1.5%] border-foreground/10 border-y bg-[linear-gradient(90deg,color-mix(in_oklch,var(--certificate-paper)_81%,var(--color-foreground)),var(--certificate-paper)_25%,color-mix(in_oklch,var(--certificate-paper)_92%,var(--color-on-brand))_58%,var(--certificate-paper)_72%,color-mix(in_oklch,var(--certificate-paper)_83%,var(--color-foreground)))] shadow-[-8px_0_13px_-9px_var(--color-btn-drop)]"
            data-certificate-roll=""
            style={{ opacity: settled ? 0 : rollOpacity, scaleX: rollScale }}
          />
        </div>
      </motion.div>
    </div>
  );
}
