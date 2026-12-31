import { EASE_OUT } from "@repo/smoothui/lib/animation";
import { useReducedMotion } from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";

interface Slot {
  left: number;
  top: number;
  width: number;
}

const EASING = `cubic-bezier(${EASE_OUT.join(",")})`;
const MOVE = { duration: 300, easing: EASING };
const ENTER = { duration: 220, easing: EASING };
/** Cards this far outside the viewport still animate, so none pops at the edge. */
const MARGIN = 160;

/**
 * Slides cards to their new slot after a filter, search or sort, and fades in
 * the ones that were not there.
 *
 * The catalogue has hundreds of cards, so this reads each slot once and only
 * animates what is on screen, instead of tracking every card with `layout`.
 */
export function useGridReflow(ref: RefObject<HTMLUListElement | null>) {
  const reduceMotion = useReducedMotion();
  const slots = useRef<Map<Element, Slot> | null>(null);
  const running = useRef(new Map<Element, Animation>());

  // The grid moves when the window resizes. Refresh the slots without moving.
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) {
      return;
    }
    const observer = new ResizeObserver(() => {
      slots.current = readSlots(grid);
    });
    observer.observe(grid);
    return () => observer.disconnect();
  }, [ref]);

  // No dependencies on purpose: any render can reorder the children.
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) {
      return;
    }
    const before = slots.current;
    const after = readSlots(grid);
    slots.current = after;
    if (!before || reduceMotion) {
      return;
    }

    const gridTop = grid.getBoundingClientRect().top;
    const visible = ({ top, width }: Slot) =>
      gridTop + top < window.innerHeight + MARGIN &&
      gridTop + top + width > -MARGIN;

    for (const [card, slot] of after) {
      const from = before.get(card);
      const moved =
        !from ||
        from.left !== slot.left ||
        from.top !== slot.top ||
        from.width !== slot.width;
      if (!(moved && visible(slot))) {
        continue;
      }

      let keyframes: Keyframe[] = [
        { opacity: 0, transform: "scale(0.96)" },
        { opacity: 1, transform: "none" },
      ];
      const slides = from?.width === slot.width && visible(from);
      if (from && slides) {
        // Continue from where an unfinished move left the card.
        const current = running.current.has(card)
          ? new DOMMatrix(getComputedStyle(card).transform)
          : new DOMMatrix();
        const x = from.left - slot.left + current.e;
        const y = from.top - slot.top + current.f;
        keyframes = [
          { transform: `translate(${x}px, ${y}px)` },
          { transform: "none" },
        ];
      }

      running.current.get(card)?.cancel();
      const animation = card.animate(keyframes, slides ? MOVE : ENTER);
      running.current.set(card, animation);
      animation.onfinish = () => running.current.delete(card);
    }
  });
}

/** `offset*` ignores transforms, so a card in motion still reports its slot. */
function readSlots(grid: HTMLUListElement) {
  const slots = new Map<Element, Slot>();
  for (const card of grid.children) {
    if (card instanceof HTMLElement) {
      slots.set(card, {
        left: card.offsetLeft - grid.offsetLeft,
        top: card.offsetTop - grid.offsetTop,
        width: card.offsetWidth,
      });
    }
  }
  return slots;
}
