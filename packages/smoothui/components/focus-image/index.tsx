"use client";
import { cn } from "@repo/smoothui-utils";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type ComponentPropsWithRef, type MouseEvent, useRef } from "react";
import { EASE_OUT, SPRING_SNAPPY } from "../../lib/animation";

export type FocusImageProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & { src: string; alt: string };
export default function FocusImage({
  className,
  src,
  alt,
  onClick,
  ...props
}: FocusImageProps) {
  const reduced = useReducedMotion(),
    dialog = useRef<HTMLDialogElement>(null),
    photo = useRef<HTMLImageElement>(null),
    thumb = useRef<HTMLImageElement>(null),
    closing = useRef(false),
    x = useMotionValue(0),
    y = useMotionValue(0);
  function morph(back: boolean) {
    const image = photo.current,
      start = thumb.current?.getBoundingClientRect();
    if (!(image && start) || reduced) {
      if (back) {
        dialog.current?.close();
      }
      return;
    }
    for (const a of image.getAnimations()) {
      a.cancel();
    }
    const w = image.offsetWidth,
      h = image.offsetHeight;
    const scale = Math.max(start.width / w, start.height / h);
    const cx = Math.max(0, (w - start.width / scale) / 2),
      cy = Math.max(0, (h - start.height / scale) / 2);
    const button = thumb.current?.parentElement;
    const radius = button ? getComputedStyle(button).borderRadius : "0px";
    const pose = {
      clipPath: `inset(${cy}px ${cx}px round ${radius})`,
      transform: `translate(${start.left + (start.width - innerWidth) / 2}px,${start.top + (start.height - innerHeight) / 2}px) scale(${scale})`,
    };
    const open = {
      clipPath: "inset(0px 0px round 0px)",
      transform: `translate(${x.get()}px,${y.get()}px) scale(1)`,
    };
    const a = image.animate(back ? [open, pose] : [pose, open], {
      duration: back ? 240 : 360,
      easing: `cubic-bezier(${EASE_OUT.join(",")})`,
    });
    if (back) {
      a.onfinish = () => dialog.current?.close();
    }
  }
  function close() {
    if (closing.current) {
      return;
    }
    closing.current = true;
    x.stop();
    y.stop();
    morph(true);
  }
  function show(e: MouseEvent<HTMLButtonElement>) {
    onClick?.(e);
    if (e.defaultPrevented) {
      return;
    }
    closing.current = false;
    x.jump(0);
    y.jump(0);
    dialog.current?.showModal();
    if (thumb.current) {
      thumb.current.style.visibility = "hidden";
    }
    morph(false);
  }
  return (
    <>
      <button
        {...props}
        type="button"
        className={cn(
          "focus-ring aspect-[2.28] w-full max-w-xl cursor-zoom-in overflow-hidden rounded-xl outline-none disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        onClick={show}
        aria-haspopup="dialog"
        aria-label={`Enlarge ${alt}`}
      >
        <img
          ref={thumb}
          src={src}
          alt=""
          draggable={false}
          className="size-full object-cover"
        />
      </button>
      <dialog
        ref={dialog}
        onClose={() => {
          if (thumb.current) {
            thumb.current.style.visibility = "";
          }
        }}
        aria-label={alt}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        className="m-auto max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-foreground/40 backdrop:backdrop-blur-md"
      >
        <div className="relative grid h-dvh w-screen place-items-center">
          <button
            type="button"
            aria-label="Close preview"
            onClick={close}
            className="focus-ring absolute inset-0 cursor-zoom-out outline-none focus-visible:ring-inset"
          />
          <motion.img
            ref={photo}
            src={src}
            alt={alt}
            className="relative max-h-[90dvh] max-w-none touch-none select-none rounded-xl object-contain"
            style={{ maxWidth: "min(90vw,1000px)", width: "auto", x, y }}
            draggable={false}
            drag
            dragMomentum={false}
            onTap={close}
            onDragEnd={(_, info) => {
              if (
                Math.hypot(info.offset.x, info.offset.y) >
                  Math.min(innerWidth, innerHeight) * 0.18 ||
                Math.hypot(info.velocity.x, info.velocity.y) > 760
              ) {
                close();
                return;
              }
              if (reduced) {
                x.jump(0);
                y.jump(0);
              } else {
                animate(x, 0, SPRING_SNAPPY);
                animate(y, 0, SPRING_SNAPPY);
              }
            }}
          />
        </div>
      </dialog>
    </>
  );
}
