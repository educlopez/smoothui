"use client";

import { type RefObject, useEffect } from "react";

interface OutsidePressOptions {
  active: boolean;
  boundary: RefObject<HTMLElement | null>;
  includeChildFrames?: boolean;
  onOutsidePress: (event: PointerEvent) => void;
}

export function useOutsidePress({
  active,
  boundary,
  includeChildFrames = false,
  onOutsidePress,
}: OutsidePressOptions) {
  useEffect(() => {
    const root = boundary.current;
    if (!(active && root)) {
      return;
    }
    const owner = root.ownerDocument;
    const onPress = (event: PointerEvent) => {
      if (!event.composedPath().includes(root)) {
        onOutsidePress(event);
      }
    };

    owner.addEventListener("pointerdown", onPress, true);

    // The docs content and the live example are different documents.
    const parent = owner.defaultView?.frameElement?.ownerDocument;
    parent?.addEventListener("pointerdown", onPress, true);

    const frames = new Map<HTMLIFrameElement, Document>();
    const bindFrame = (frame: HTMLIFrameElement) => {
      const previous = frames.get(frame);
      previous?.removeEventListener("pointerdown", onPress, true);
      frames.delete(frame);
      if (root.contains(frame)) {
        return;
      }
      const frameDocument = frame.contentDocument;
      if (frameDocument) {
        frames.set(frame, frameDocument);
        frameDocument.addEventListener("pointerdown", onPress, true);
      }
    };

    const onFrameLoad = (event: Event) => {
      if (event.target instanceof HTMLIFrameElement) {
        bindFrame(event.target);
      }
    };

    if (includeChildFrames) {
      for (const frame of owner.querySelectorAll("iframe")) {
        bindFrame(frame);
      }
      owner.addEventListener("load", onFrameLoad, true);
    }

    return () => {
      owner.removeEventListener("pointerdown", onPress, true);
      parent?.removeEventListener("pointerdown", onPress, true);
      owner.removeEventListener("load", onFrameLoad, true);
      for (const frameDocument of frames.values()) {
        frameDocument.removeEventListener("pointerdown", onPress, true);
      }
    };
  }, [active, boundary, includeChildFrames, onOutsidePress]);
}
