"use client";

import Avatar from "@repo/smoothui/components/avatar";
import Badge from "@repo/smoothui/components/badge";
import Checkbox from "@repo/smoothui/components/checkbox";
import Empty from "@repo/smoothui/components/empty";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { cn } from "@repo/smoothui-utils";
import { Archive, Newspaper, Paperclip, SearchX, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { KeyboardEvent } from "react";
import { DURATION_INSTANT, SPRING_DEFAULT } from "../../lib/animation";
import {
  authorOf,
  latestMessage,
  type Pitch,
  type PitchTiming,
} from "./pitch-data";

export type PitchRemoval = "archived" | "deleted";

export interface PitchListProps {
  activeId: string | null;
  /** True while a search is on, which changes what the empty state says. */
  isSearching: boolean;
  onClearSearch: () => void;
  onOpen: (id: string) => void;
  onRemove: (ids: string[], removal: PitchRemoval) => void;
  onToggle: (id: string, checked: boolean) => void;
  pitches: Pitch[];
  selected: ReadonlySet<string>;
}

export const TimingBadge = ({ timing }: { timing: PitchTiming }) => {
  if (timing === "evergreen") {
    return null;
  }
  return timing === "now" ? (
    <Badge size="md" variant="destructive">
      Time-sensitive
    </Badge>
  ) : (
    <Badge size="md" variant="warning">
      This issue
    </Badge>
  );
};

/** Up, Down, Home and End walk the rows, the way a mail client's list does. */
const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
  const list = event.currentTarget.closest("ul");
  const rows = [...(list?.querySelectorAll<HTMLElement>("[data-pitch]") ?? [])];
  const at = rows.indexOf(event.currentTarget);
  const next: Record<string, number> = {
    ArrowDown: Math.min(at + 1, rows.length - 1),
    ArrowUp: Math.max(at - 1, 0),
    End: rows.length - 1,
    Home: 0,
  };
  if (event.key in next) {
    event.preventDefault();
    rows[next[event.key]]?.focus();
  }
};

export const PitchList = ({
  activeId,
  pitches,
  isSearching,
  onClearSearch,
  onOpen,
  onRemove,
  onToggle,
  selected,
}: PitchListProps) => {
  const shouldReduceMotion = useReducedMotion();

  if (pitches.length === 0) {
    return isSearching ? (
      <Empty
        action={
          <SmoothButton onClick={onClearSearch} type="button" variant="outline">
            Clear search
          </SmoothButton>
        }
        className="m-auto py-16"
        description="Try an author, a title or a section."
        icon={<SearchX aria-hidden="true" />}
        title="No pitches match"
      />
    ) : (
      <Empty
        className="m-auto py-16"
        icon={<Newspaper aria-hidden="true" />}
        title="Nothing here"
      />
    );
  }

  return (
    <ul aria-label="Pitches" className="relative flex flex-col gap-0.5 p-2">
      <AnimatePresence initial={false} mode="popLayout">
        {pitches.map((pitch) => {
          const author = authorOf(pitch);
          const latest = latestMessage(pitch);
          const isActive = pitch.id === activeId;
          return (
            <motion.li
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                "group relative flex items-start gap-3 rounded-lg px-3 py-3",
                isActive
                  ? "bg-foreground/[0.07]"
                  : "hover:bg-foreground/[0.03]",
              )}
              exit={
                shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -24 }
              }
              initial={shouldReduceMotion ? false : { opacity: 0, x: -24 }}
              key={pitch.id}
              layout={shouldReduceMotion ? false : "position"}
              transition={
                shouldReduceMotion ? DURATION_INSTANT : SPRING_DEFAULT
              }
            >
              <span className="relative z-10 flex h-10 items-center">
                <Checkbox
                  aria-label={`Select ${pitch.subject}`}
                  checked={selected.has(pitch.id)}
                  onCheckedChange={(checked: boolean) =>
                    onToggle(pitch.id, checked)
                  }
                />
              </span>
              {pitch.cover ? (
                <img
                  alt=""
                  className="aspect-[4/5] w-14 shrink-0 rounded-md object-cover"
                  height={70}
                  src={pitch.cover}
                  width={56}
                />
              ) : (
                <span className="flex w-14 shrink-0 justify-center">
                  <Avatar
                    alt=""
                    fallback={author.name.slice(0, 1)}
                    size="lg"
                    src={author.avatar}
                  />
                </span>
              )}
              {/* The button's ::after covers the row, so the whole row opens
                  the pitch without nesting buttons inside a button. */}
              <button
                aria-current={isActive ? "true" : undefined}
                className="after:state-transition min-w-0 flex-1 text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-[3px] focus-visible:after:ring-ring/80 focus-visible:after:ring-inset"
                data-pitch={pitch.id}
                onClick={() => onOpen(pitch.id)}
                onKeyDown={moveFocus}
                type="button"
              >
                <span className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-sm",
                      pitch.unread ? "font-semibold" : "font-medium",
                    )}
                  >
                    {pitch.subject}
                  </span>
                  <span className="shrink-0 text-muted-foreground text-xs tabular-nums pointer-fine:group-focus-within:opacity-0 pointer-fine:group-hover:opacity-0">
                    {latest.time.replace("Today, ", "")}
                  </span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {author.name}
                    <span className="text-muted-foreground">
                      {" · "}
                      {pitch.brief.section}
                    </span>
                  </span>
                  {latest.attachments?.length ? (
                    <>
                      <Paperclip
                        aria-hidden="true"
                        className="shrink-0 text-muted-foreground"
                        size={14}
                      />
                      <span className="sr-only">Has attachments</span>
                    </>
                  ) : null}
                  {pitch.unread ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full bg-brand"
                      />
                      <span className="sr-only">Unread</span>
                    </>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-muted-foreground text-sm">
                  {latest.from.email === author.email
                    ? null
                    : `${latest.outgoing ? "You" : latest.from.name.split(" ")[0]}: `}
                  {latest.body[0]}
                </span>
                {pitch.timing === "evergreen" ? null : (
                  <span className="mt-2 flex">
                    <TimingBadge timing={pitch.timing} />
                  </span>
                )}
              </button>
              <span className="absolute top-1.5 right-2 z-10 pointer-fine:flex hidden opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
                <SmoothButton
                  aria-label={`Archive ${pitch.subject}`}
                  className="text-muted-foreground"
                  onClick={() => onRemove([pitch.id], "archived")}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <Archive aria-hidden="true" />
                </SmoothButton>
                <SmoothButton
                  aria-label={`Delete ${pitch.subject}`}
                  className="text-muted-foreground"
                  onClick={() => onRemove([pitch.id], "deleted")}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 aria-hidden="true" />
                </SmoothButton>
              </span>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
};

export default PitchList;
