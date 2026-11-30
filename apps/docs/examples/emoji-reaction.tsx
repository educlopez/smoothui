"use client";

import EmojiReaction, {
  type EmojiReactionItem,
} from "@repo/smoothui/components/emoji-reaction";
import { useState } from "react";

const EMOJI_LABELS: Record<string, string> = {
  "\u{1F4AF}": "Nailed it",
  "\u{1F60D}": "Love it",
  "\u{1F389}": "Celebrate",
  "\u{1F440}": "Eyes",
  "\u{1F525}": "Fire",
  "\u{1F680}": "Ship it",
};

const INITIAL_POST: EmojiReactionItem[] = [
  { count: 24, emoji: "\u{1F44D}", id: "like", label: "Like", reacted: true },
  { count: 9, emoji: "\u2764\uFE0F", id: "love", label: "Love" },
  { count: 3, emoji: "\u{1F602}", id: "haha", label: "Haha" },
];

const applyReaction = (
  current: EmojiReactionItem[],
  id: string,
  nextReacted: boolean
): EmojiReactionItem[] => {
  const existing = current.find((reaction) => reaction.id === id);
  if (existing) {
    return current.map((reaction) =>
      reaction.id === id
        ? {
            ...reaction,
            count: Math.max(0, (reaction.count ?? 0) + (nextReacted ? 1 : -1)),
            reacted: nextReacted,
          }
        : reaction
    );
  }
  // The picker reports an emoji that isn't in the bar yet — append it.
  return [
    ...current,
    {
      count: 1,
      emoji: id,
      id,
      label: EMOJI_LABELS[id] ?? "Reaction",
      reacted: true,
    },
  ];
};

export default function EmojiReactionDemo() {
  const [post, setPost] = useState(INITIAL_POST);
  return (
    <div className="flex min-h-56 w-full items-center justify-center">
      <EmojiReaction
        burst
        onReact={(id, nextReacted) =>
          setPost((current) => applyReaction(current, id, nextReacted))
        }
        reactions={post}
        showPicker
        size="lg"
      />
    </div>
  );
}
