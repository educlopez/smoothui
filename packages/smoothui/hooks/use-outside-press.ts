"use client";

import { type RefObject, useEffect } from "react";

/** Safari doesn't focus tapped buttons. Blur alone can leave a preview open. */
export function useOutsidePress(
  root: RefObject<HTMLElement | null>,
  enabled: boolean,
  dismiss: () => void,
) {
  useEffect(() => {
    const node = root.current;
    if (!(enabled && node)) {
      return;
    }

    const handlePress = (event: PointerEvent) => {
      if (!event.composedPath().includes(node)) {
        dismiss();
      }
    };

    const doc = node.ownerDocument;
    doc.addEventListener("pointerdown", handlePress, true);
    return () => doc.removeEventListener("pointerdown", handlePress, true);
  }, [root, enabled, dismiss]);
}
