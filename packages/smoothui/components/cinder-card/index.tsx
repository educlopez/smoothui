"use client";

import DustAway from "@repo/smoothui/components/dust-away";
import { cn } from "@repo/smoothui-utils";
import { Download, Heart, Trash2 } from "lucide-react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { type ComponentPropsWithRef, useState } from "react";
import { DURATION_INSTANT, EASE_OUT } from "../../lib/animation";

export type CinderCardProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  src: string;
  alt: string;
  /** A value below one displays the progress ring and aurora. */
  progress?: number;
  onDelete: () => void;
  onDownload?: () => void;
  liked?: boolean;
  onLikedChange?: (liked: boolean) => void;
};

const reveal = { duration: 0.34, ease: EASE_OUT };
const tilt = { damping: 26, stiffness: 240 };
const control =
  "focus-ring grid size-10 place-items-center rounded-full bg-smooth-1000/75 text-smooth-50 outline-none hover:bg-smooth-950 dark:bg-smooth-50/75 dark:text-smooth-1000 dark:hover:bg-smooth-100 pointer-fine:translate-x-3 pointer-fine:opacity-0 pointer-fine:group-focus-within:translate-x-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:translate-x-0 pointer-fine:group-hover:opacity-100 motion-safe:transition-[transform,opacity,background-color] motion-safe:duration-200";
const still = "(prefers-reduced-motion: reduce)";

function CardActions({
  liked,
  onLikedChange,
  onDownload,
  onRemove,
}: Pick<CinderCardProps, "liked" | "onLikedChange" | "onDownload"> & {
  onRemove: () => void;
}) {
  return (
    <fieldset
      aria-label="Image actions"
      className="absolute inset-y-3 end-2 flex flex-col justify-center gap-1.5"
    >
      <legend className="sr-only">Image actions</legend>
      {onLikedChange ? (
        <button
          aria-label="Favorite image"
          aria-pressed={liked}
          className={control}
          onClick={() => onLikedChange(!liked)}
          type="button"
        >
          <Heart
            aria-hidden="true"
            className={liked ? "fill-current" : undefined}
            size={16}
          />
        </button>
      ) : null}
      {onDownload ? (
        <button
          aria-label="Download image"
          className={cn(control, "motion-safe:delay-50")}
          onClick={onDownload}
          type="button"
        >
          <Download aria-hidden="true" size={16} />
        </button>
      ) : null}
      <button
        aria-label="Delete image"
        className={cn(control, "motion-safe:delay-100")}
        onClick={onRemove}
        type="button"
      >
        <Trash2 aria-hidden="true" size={16} />
      </button>
    </fieldset>
  );
}

function ProgressRing({ amount }: { amount: number }) {
  const value = Math.round(amount * 100);
  return (
    <div className="relative grid justify-items-center gap-2">
      <div
        aria-label="Image progress"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={value}
        className="relative grid size-12 place-items-center font-mono text-xs tabular-nums"
        role="progressbar"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 -rotate-90"
          viewBox="0 0 48 48"
        >
          <circle
            cx="24"
            cy="24"
            fill="none"
            r="20"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <circle
            cx="24"
            cy="24"
            fill="none"
            pathLength="1"
            r="20"
            stroke="currentColor"
            strokeDasharray={`${amount} 1`}
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
        {value}%
      </div>
      <span className="text-current/75 text-xs">
        {amount > 0.72 ? "Revealing…" : "Preparing…"}
      </span>
    </div>
  );
}

export default function CinderCard({
  src,
  alt,
  progress = 1,
  onDelete,
  onDownload,
  liked = false,
  onLikedChange,
  className,
  onPointerLeave,
  onPointerMove,
  ...props
}: CinderCardProps) {
  const [disposition, setDisposition] = useState<"photo" | "dust" | "removed">(
    "photo",
  );
  const reduced = useReducedMotion();
  const rotateX = useSpring(0, tilt);
  const rotateY = useSpring(0, tilt);
  const lightX = useMotionValue(50);
  const lightY = useMotionValue(35);
  const reflection = useMotionTemplate`radial-gradient(ellipse at ${lightX}% ${lightY}%, color-mix(in oklab, var(--color-on-brand) 28%, transparent), transparent 58%)`;
  const amount = Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : 0;
  const ready = amount === 1;
  const live = disposition === "photo";
  const transition = reduced ? DURATION_INSTANT : reveal;
  const photoMix = ready ? 1 : Math.max(0, (amount - 0.78) / 0.32);

  function resetTilt() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <div
      {...props}
      className={cn(
        "group perspective-[840px] relative isolate aspect-[4/5] w-full max-w-[17rem]",
        className,
      )}
      data-cinder-state={live && !ready ? "loading" : disposition}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        resetTilt();
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (
          !(live && ready) ||
          reduced ||
          event.defaultPrevented ||
          event.pointerType !== "mouse" ||
          window.matchMedia(still).matches
        ) {
          return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width);
        const y = (event.clientY - rect.top) / Math.max(1, rect.height);
        rotateX.set((0.5 - y) * 13);
        rotateY.set((x - 0.5) * 16);
        lightX.set(x * 100);
        lightY.set(y * 100);
      }}
    >
      {disposition === "removed" ? null : (
        <motion.div
          className="relative size-full rounded-2xl"
          data-cinder-surface=""
          style={{ rotateX, rotateY }}
        >
          {live ? (
            <motion.div
              aria-hidden="true"
              animate={{ opacity: ready ? 0 : 1 }}
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[color-mix(in_oklab,var(--color-smooth-1000)_93%,var(--color-smooth-50))] dark:bg-smooth-100"
              initial={false}
              transition={transition}
            />
          ) : null}
          <motion.div
            animate={{ opacity: photoMix, scale: reduced || ready ? 1 : 1.035 }}
            className="absolute inset-0 rounded-[inherit]"
            initial={false}
            transition={transition}
          >
            <DustAway
              active={!live}
              alt={ready ? alt : ""}
              className="size-full rounded-[inherit]"
              onComplete={() => {
                setDisposition("removed");
                onDelete();
              }}
              src={src}
            />
          </motion.div>
          {live ? (
            <motion.div
              animate={{
                opacity: ready ? 0 : 1,
                scale: ready && !reduced ? 1.12 : 1,
              }}
              aria-hidden={ready}
              className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden rounded-[inherit] text-smooth-50 dark:text-smooth-1000"
              initial={false}
              transition={transition}
            >
              <motion.div
                animate={{
                  opacity: 0.21 + Math.sin(amount * Math.PI) * 0.79,
                  rotate: reduced ? 0 : -20 + amount * 54,
                  x: reduced ? 0 : `${amount * 43 - 24}%`,
                  y: reduced ? 0 : `${amount * 76 - 44}%`,
                }}
                className="absolute -inset-[37%] bg-[radial-gradient(ellipse_32%_9%_at_42%_51%,var(--color-brand-lighter)_0%,transparent_78%),radial-gradient(ellipse_40%_12%_at_37%_54%,var(--color-blue)_0%,transparent_85%),radial-gradient(ellipse_33%_14%_at_56%_49%,var(--color-brand)_0%,transparent_86%),radial-gradient(ellipse_43%_16%_at_60%_58%,var(--color-green)_0%,transparent_82%),radial-gradient(ellipse_22%_7%_at_60%_48%,var(--color-amber)_0%,transparent_78%)] blur-md"
                initial={false}
                transition={transition}
              />
              <ProgressRing amount={amount} />
            </motion.div>
          ) : null}
          {ready && live ? (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-200 pointer-fine:group-hover:opacity-100 motion-reduce:hidden"
                style={{ backgroundImage: reflection }}
              />
              <CardActions
                liked={liked}
                onDownload={onDownload}
                onLikedChange={onLikedChange}
                onRemove={() => {
                  resetTilt();
                  setDisposition("dust");
                }}
              />
            </>
          ) : null}
        </motion.div>
      )}
    </div>
  );
}
