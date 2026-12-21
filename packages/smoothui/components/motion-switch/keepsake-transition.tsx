"use client";

import { cn } from "@repo/smoothui-utils";
import { motion, useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { type SceneProps, sceneTiming } from "./scene-timing";

export const keepsakeEffects = [
  "record",
  "postcard",
  "ticket",
  "instant",
  "folder",
  "filmstrip",
  "tag",
  "book",
] as const;
type Effect = (typeof keepsakeEffects)[number];
export type KeepsakeTransitionProps = SceneProps &
  Omit<ComponentPropsWithRef<"span">, "children"> & {
    effect: Effect;
    /** Artwork for the physical object. */
    src: string;
    /** Accessible description, or empty for a decorative scene. */
    alt: string;
    /** Optional caption on the reverse or printed label. */
    caption?: string;
  };
interface Model {
  active: boolean;
  caption: string;
  src: string;
  timing: ReturnType<typeof sceneTiming>["timing"];
}
function Art({ src, className }: { src: string; className?: string }) {
  return (
    <span
      className={cn("absolute inset-0 bg-center bg-cover", className)}
      style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
    />
  );
}

function RecordSleeve({ active, src, timing, caption }: Model) {
  return (
    <motion.span
      className="relative block size-28"
      initial={false}
      animate={{ rotate: active ? -5 : 0, x: active ? -38 : -7 }}
      transition={timing(0, true)}
    >
      <motion.span
        initial={false}
        animate={{ rotate: active ? 144 : 0, x: active ? 84 : 20 }}
        transition={timing(0.42, true)}
        className="absolute inset-0.5 grid place-items-center rounded-full bg-foreground shadow-lg ring-1 ring-foreground/10"
        style={{
          backgroundImage:
            "repeating-radial-gradient(circle,transparent 0 2px,color-mix(in oklab,var(--color-background) 14%,transparent) 2.5px 3px),conic-gradient(transparent 5%,color-mix(in oklab,var(--color-background) 28%,transparent),transparent 30%,transparent 55%,color-mix(in oklab,var(--color-background) 24%,transparent),transparent 80%)",
        }}
      >
        <span className="relative grid size-11 place-items-center overflow-hidden rounded-full bg-card">
          <Art src={src} />
          <span className="z-10 size-2 rounded-full bg-background ring-2 ring-foreground/50" />
        </span>
      </motion.span>
      <span className="absolute inset-0 overflow-hidden rounded-sm bg-card shadow-lg ring-1 ring-foreground/10">
        <Art src={src} />
        <span className="absolute inset-y-0 left-1 w-px bg-card/40 shadow-sm" />
        {caption.length > 0 && (
          <span className="absolute top-2 right-2 rounded-sm bg-card px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest">
            {caption}
          </span>
        )}
      </span>
    </motion.span>
  );
}
function Postcard({ active, src, timing, caption }: Model) {
  return (
    <motion.span
      className="transform-3d relative block h-28 w-44"
      initial={false}
      animate={{ rotate: active ? 4 : -5, rotateY: active ? 180 : 0 }}
      transition={timing(0, true)}
    >
      <span className="backface-hidden absolute inset-0 overflow-hidden rounded-sm bg-card shadow-lg ring-1 ring-foreground/10">
        <Art src={src} className="inset-1.5" />
      </span>
      <span className="backface-hidden absolute inset-0 rotate-y-180 rounded-sm bg-card shadow-lg ring-1 ring-foreground/10">
        <span className="absolute top-4 right-1/2 bottom-4 w-px bg-border" />
        <span className="absolute top-2 right-2 h-9 w-7 rotate-6 border-2 border-foreground/20 border-dotted">
          <Art src={src} className="inset-0.5" />
        </span>
        <span className="absolute top-7 left-2 w-[40%] text-wrap font-serif text-sm italic leading-tight">
          {caption}
        </span>
        <span
          className="absolute right-3 bottom-5 h-8 w-14"
          style={{
            background:
              "repeating-linear-gradient(transparent 0 9px,var(--color-border) 9px 10px)",
          }}
        />
      </span>
    </motion.span>
  );
}
function Ticket({ active, src, timing, caption }: Model) {
  return (
    <motion.span
      initial={false}
      animate={{ rotate: active ? 0 : -7 }}
      transition={timing()}
      className="relative flex h-24 w-48 drop-shadow-md"
    >
      <motion.span
        initial={false}
        animate={{ rotate: active ? -6 : 0, x: active ? -10 : 0 }}
        transition={timing(0.25)}
        className="relative flex w-36 flex-col overflow-hidden rounded-l-lg bg-card p-1.5"
      >
        <Art src={src} className="static block h-14 rounded-sm" />
        <span className="mt-1 flex items-center justify-between px-1 font-mono text-[10px] uppercase tracking-wider">
          {caption}
          <span className="size-2 rounded-full bg-brand" />
        </span>
      </motion.span>
      <motion.span
        initial={false}
        animate={{
          rotate: active ? 24 : 0,
          x: active ? 17 : 0,
          y: active ? 10 : 0,
        }}
        transition={timing(0.15, true)}
        className="relative w-12 origin-top-left rounded-r-lg border-foreground/35 border-l border-dashed bg-card"
        style={{
          maskImage:
            "radial-gradient(circle at 0% 50%,transparent 2px,currentColor 2.5px)",
          maskSize: "100% 8px",
        }}
      >
        <span
          className="absolute inset-x-3 inset-y-2"
          style={{
            background:
              "repeating-linear-gradient(var(--color-foreground) 0 1px, transparent 1px 3px,var(--color-foreground) 3px 6px, transparent 6px 8px,var(--color-foreground) 8px 10px,transparent 10px 11px)",
          }}
        />
      </motion.span>
    </motion.span>
  );
}
function Instant({ active, src, timing, caption }: Model) {
  return (
    <span className="relative block h-36 w-44">
      <span className="absolute inset-x-2 top-1 h-3 rounded-full border-4 border-smooth-400 bg-foreground shadow-inner" />
      <span className="absolute inset-x-0 top-2.5 bottom-0 flex justify-center overflow-hidden">
        <motion.span
          initial={false}
          animate={{ rotate: active ? 4 : 0, y: active ? 4 : -72 }}
          transition={timing(0.05, true)}
          className="relative block h-28 w-24 rounded-sm bg-card shadow-lg ring-1 ring-foreground/10"
        >
          <Art src={src} className="inset-1.5 bottom-6" />
          <span className="absolute inset-x-1 bottom-1 truncate font-serif text-xs italic">
            {caption}
          </span>
        </motion.span>
        <span className="absolute inset-x-5 top-0 h-3 bg-linear-to-b from-foreground/30 to-transparent" />
      </span>
    </span>
  );
}
function Folder({ active, src, timing }: Model) {
  return (
    <span className="perspective-normal relative mt-8 block h-[84px] w-32">
      <span className="absolute inset-0 rounded-xl bg-brand shadow-sm" />
      <span className="absolute -top-2 left-0 h-5 w-14 rounded-t-lg bg-brand" />
      {[-1, 1].map((side) => (
        <motion.span
          key={side}
          initial={false}
          animate={{
            rotate: side * (active ? 13 : 4),
            x: side * (active ? 14 : 7),
            y: active ? -48 : -8,
          }}
          transition={timing(side === 1 ? 0.4 : 0.25)}
          className="absolute inset-x-5 top-0 h-[76px] overflow-hidden rounded-lg bg-card shadow-md ring-1 ring-foreground/10"
        >
          <Art src={src} className="inset-1 rounded-sm" />
        </motion.span>
      ))}
      <motion.span
        className="absolute inset-x-0 bottom-0 h-[90%] origin-bottom rounded-xl bg-brand shadow-md ring-1 ring-card/20 ring-inset"
        initial={false}
        animate={{ rotateX: active ? -48 : -8 }}
        transition={timing(0, true)}
      >
        <span className="absolute inset-0 rounded-[inherit] bg-linear-to-b from-card/35 to-transparent" />
        <span className="absolute bottom-3 left-3 h-1 w-6 rounded-full bg-card/65" />
      </motion.span>
    </span>
  );
}
function Filmstrip({ active, src, timing }: Model) {
  return (
    <span className="block w-52 -rotate-6 overflow-hidden rounded-sm bg-foreground py-1 shadow-md">
      <motion.span
        className="flex w-max flex-col gap-1"
        initial={false}
        animate={{ x: active ? -130 : -25 }}
        transition={timing(0.14, true)}
      >
        {["top", "bottom"].map((edge) => (
          <span
            key={edge}
            className={cn("block h-1.5", edge === "bottom" && "order-last")}
            style={{
              background:
                "repeating-linear-gradient(90deg,transparent 0 5px,var(--color-background) 5px 11px)",
            }}
          />
        ))}
        <span className="flex gap-1">
          {["left", "center", "right", "edge"].map((name, i) => (
            <span
              key={name}
              className="block h-20 w-24 bg-cover"
              style={{
                backgroundImage: `url(${JSON.stringify(src)})`,
                backgroundPosition: `${i * 33}% 50%`,
                backgroundSize: "auto 165%",
              }}
            />
          ))}
        </span>
      </motion.span>
    </span>
  );
}
function Tag({ active, src, timing, caption }: Model) {
  return (
    <span className="relative block h-36 w-28">
      <span className="absolute top-0 left-1/2 h-8 w-px bg-foreground" />
      <motion.span
        initial={false}
        animate={{ rotate: active ? 32 : -24 }}
        transition={timing(0.12, true)}
        className="absolute inset-x-4 top-6 flex h-28 origin-[50%_10%] flex-col place-items-center rounded-xl bg-card p-1.5 shadow-lg ring-1 ring-foreground/10"
      >
        <span className="mb-1.5 size-2 rounded-full bg-foreground ring-2 ring-smooth-400" />
        <span className="relative block size-16 overflow-hidden rounded-lg">
          <Art src={src} />
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-widest">
          {caption}
        </span>
      </motion.span>
    </span>
  );
}
function Book({ active, src, timing, caption }: Model) {
  return (
    <motion.span
      initial={false}
      animate={{ x: active ? 46 : 0 }}
      transition={timing(0, true)}
      className="perspective-normal relative block h-32 w-24"
    >
      <span className="absolute inset-0 grid place-items-center rounded-r-md border border-border bg-card p-2 font-serif text-base italic leading-tight shadow-sm">
        {caption}
      </span>
      <motion.span
        initial={false}
        animate={{ rotateY: active ? -162 : 0 }}
        transition={timing(0.15, true)}
        className="transform-3d absolute inset-0 origin-left rounded-r-md shadow-lg"
      >
        <span className="backface-hidden absolute inset-0 overflow-hidden rounded-r-md">
          <Art src={src} />
          <span className="absolute inset-y-0 left-1.5 w-px bg-card/40" />
        </span>
        <span className="backface-hidden absolute inset-0 rotate-y-180 rounded-l-md border border-border bg-card">
          <Art src={src} className="inset-x-3 inset-y-5" />
        </span>
      </motion.span>
    </motion.span>
  );
}
const objects = {
  book: Book,
  filmstrip: Filmstrip,
  folder: Folder,
  instant: Instant,
  postcard: Postcard,
  record: RecordSleeve,
  tag: Tag,
  ticket: Ticket,
};
export function KeepsakeTransition({
  active,
  src,
  caption = "",
  effect,
  alt,
  className,
  playbackRate,
  ...props
}: KeepsakeTransitionProps) {
  const { timing } = sceneTiming(useReducedMotion(), playbackRate);
  const Scene = objects[effect];
  return (
    <span
      {...props}
      className={cn(
        "perspective-normal relative inline-grid h-44 w-60 max-w-full place-items-center",
        className,
      )}
      role="img"
      aria-label={alt || undefined}
      aria-hidden={!alt}
    >
      <Scene active={active} src={src} caption={caption} timing={timing} />
    </span>
  );
}
