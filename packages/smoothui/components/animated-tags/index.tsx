"use client";

import { cn } from "@repo/smoothui-utils";
import { CircleX, Plus } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  type MouseEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { DURATION_INSTANT, spring } from "../../lib/animation";

export interface AnimatedTagsProps {
  className?: string;
  initialTags?: string[];
  onChange?: (selected: string[]) => void;
  selectedTags?: string[];
}

function TagButton({
  tag,
  selected,
  onSelect,
}: {
  tag: string;
  selected: boolean;
  onSelect: (tag: string, event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const reduced = useReducedMotion();
  const Icon = selected ? CircleX : Plus;

  return (
    <motion.button
      aria-label={`${selected ? "Remove" : "Add"} ${tag}`}
      className={cn(
        "state-transition focus-ring flex min-h-10 max-w-full items-center gap-1.5 rounded-md border border-border px-2.5 text-sm outline-none hover:bg-muted",
        selected
          ? "bg-primary text-primary-foreground"
          : "bg-card text-foreground",
      )}
      data-selected={selected}
      data-tag={tag}
      initial={false}
      layout={reduced ? false : "position"}
      layoutId={reduced ? undefined : tag}
      onClick={(event) => onSelect(tag, event)}
      transition={reduced ? DURATION_INSTANT : spring.moderate}
      type="button"
    >
      <span className="truncate">{tag}</span>
      <Icon aria-hidden="true" size={14} />
    </motion.button>
  );
}

export default function AnimatedTags({
  initialTags = ["react", "tailwindcss", "javascript"],
  selectedTags: controlledSelectedTags,
  onChange,
  className,
}: AnimatedTagsProps) {
  const [internalSelected, setInternalSelected] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const layoutGroupId = useId();
  const pendingFocus = useRef<{ selected: boolean; tag: string }>(null);
  const selectedTags = controlledSelectedTags ?? internalSelected;
  const availableTags = initialTags.filter(
    (tag) => !selectedTags.includes(tag),
  );

  useLayoutEffect(() => {
    const next = pendingFocus.current;
    if (!next || selectedTags.includes(next.tag) !== next.selected) {
      return;
    }
    const buttons =
      rootRef.current?.querySelectorAll<HTMLButtonElement>("button[data-tag]");
    for (const button of buttons ?? []) {
      if (
        button.dataset.tag === next.tag &&
        button.dataset.selected === String(next.selected)
      ) {
        button.focus({ preventScroll: true });
        break;
      }
    }
    pendingFocus.current = null;
  }, [selectedTags]);

  const moveTag = (
    tag: string,
    selected: boolean,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    pendingFocus.current = event.detail === 0 ? { selected, tag } : null;
    const updated = selected
      ? [...selectedTags, tag]
      : selectedTags.filter((value) => value !== tag);
    setInternalSelected(updated);
    onChange?.(updated);
  };

  return (
    <LayoutGroup id={layoutGroupId}>
      <div
        className={cn("flex w-full min-w-0 max-w-80 flex-col gap-3", className)}
        ref={rootRef}
      >
        <div aria-label="Selected tags" className="grid gap-1.5" role="group">
          <p className="font-medium text-sm">Selected tags</p>
          <div className="flex min-h-14 w-full flex-wrap items-center gap-1.5 rounded-xl border border-input bg-card p-1.5">
            {selectedTags.map((tag) => (
              <TagButton
                key={tag}
                onSelect={(value, event) => moveTag(value, false, event)}
                selected
                tag={tag}
              />
            ))}
          </div>
        </div>
        <div
          aria-label="Available tags"
          className="flex flex-wrap gap-1.5"
          role="group"
        >
          {availableTags.map((tag) => (
            <TagButton
              key={tag}
              onSelect={(value, event) => moveTag(value, true, event)}
              selected={false}
              tag={tag}
            />
          ))}
        </div>
      </div>
    </LayoutGroup>
  );
}
