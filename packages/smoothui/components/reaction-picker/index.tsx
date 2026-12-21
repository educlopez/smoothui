"use client";
import { cn } from "@repo/smoothui-utils";
import {
  Camera,
  Cat,
  Cloud,
  Clover,
  Flame,
  Flower2,
  Gift,
  Hand,
  Headphones,
  Heart,
  HeartHandshake,
  IceCreamCone,
  Laugh,
  Medal,
  Moon,
  Music,
  PartyPopper,
  Rocket,
  Smile,
  Sparkles,
  Star,
  Sun,
  ThumbsUp,
  Zap,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useRef, useState } from "react";
import { DURATION_INSTANT, SPRING_SNAPPY } from "../../lib/animation";
export type ReactionPickerProps = ComponentPropsWithRef<"div"> & {
  onReaction?: (reaction: string) => void;
  onTint?: (token: string) => void;
};
const reactions = [
  ["Like", ThumbsUp],
  ["Love", Heart],
  ["Smile", Smile],
  ["Surprise", Sparkles],
  ["Celebrate", PartyPopper],
  ["Fire", Flame],
  ["Sun", Sun],
  ["Star", Star],
  ["Moon", Moon],
  ["Cloud", Cloud],
  ["Thanks", HeartHandshake],
  ["Medal", Medal],
  ["Launch", Rocket],
  ["Lightning", Zap],
  ["Laugh", Laugh],
  ["Flower", Flower2],
  ["Luck", Clover],
  ["Photo", Camera],
  ["Music", Music],
  ["Listen", Headphones],
  ["Cat", Cat],
  ["Treat", IceCreamCone],
  ["Gift", Gift],
  ["Wave", Hand],
] as const;
const tints = [
  "success",
  "blue",
  "brand",
  "destructive",
  "warning",
  "foreground",
];
export default function ReactionPicker({
  className,
  onReaction,
  onTint,
  ...props
}: ReactionPickerProps) {
  const reduced = useReducedMotion(),
    trigger = useRef<HTMLButtonElement>(null);
  const [open, toggle] = useState(false),
    [active, set] = useState(2),
    [tint, color] = useState("success");
  const [name, Icon] = reactions[active];
  function dismiss() {
    trigger.current?.focus({ preventScroll: true });
    toggle(false);
  }
  const keys = {
    onBlur(e: React.FocusEvent<HTMLButtonElement>) {
      if (!trigger.current?.parentElement?.contains(e.relatedTarget)) {
        toggle(false);
      }
    },
    onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
      if (e.key === "Escape") {
        dismiss();
      }
    },
  };
  const ink = (token: string) => `var(--color-${token})`;
  return (
    <div {...props} className={cn("relative flex justify-center", className)}>
      <button
        {...keys}
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-label={`React: ${name}`}
        className="focus-ring grid size-12 place-items-center rounded-full text-foreground outline-none"
        style={{
          background: `color-mix(in srgb,${ink(tint)} 30%,var(--color-card))`,
        }}
        onClick={() => toggle(!open)}
      >
        <Icon aria-hidden="true" size={22} />
      </button>
      {open === true && (
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.96, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={reduced ? DURATION_INSTANT : SPRING_SNAPPY}
          className="absolute top-full z-10 mt-2 grid w-max origin-top grid-cols-[repeat(6,2.5rem)] rounded-2xl border border-border bg-card p-1.5 shadow-xl"
        >
          {reactions.map(([label, SymbolIcon], i) => (
            <button
              {...keys}
              key={label}
              type="button"
              aria-label={label}
              aria-pressed={i === active}
              className="focus-ring state-transition grid size-10 place-items-center rounded-lg text-foreground outline-none hover:bg-muted aria-pressed:bg-primary"
              onClick={() => {
                set(i);
                onReaction?.(label);
                dismiss();
              }}
            >
              <SymbolIcon size={19} aria-hidden="true" />
            </button>
          ))}
          <div className="col-span-6 mt-1 flex border-border border-t pt-1">
            {tints.map((token) => (
              <button
                {...keys}
                type="button"
                key={token}
                aria-label={`Tint: ${token}`}
                aria-pressed={tint === token}
                className="focus-ring grid size-10 place-items-center rounded-full outline-none"
                onClick={() => {
                  color(token);
                  onTint?.(token);
                }}
              >
                <span
                  style={{ background: ink(token) }}
                  className={cn(
                    "size-5 rounded-full",
                    token === tint &&
                      "ring-1 ring-foreground ring-offset-2 ring-offset-card",
                  )}
                />
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
