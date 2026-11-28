"use client";

import FluidHoverHighlight from "@repo/smoothui/components/fluid-hover-highlight";
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

const VIEWPORT = ".docs-sidebar [data-radix-scroll-area-viewport]";
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

interface Target {
  host: HTMLElement;
  row: HTMLElement | null;
  session: number;
}

function measure(row: HTMLElement, host: HTMLElement) {
  const bounds = row.getBoundingClientRect();
  const origin = host.getBoundingClientRect();
  return {
    height: bounds.height,
    left: bounds.left - origin.left,
    top: bounds.top - origin.top,
    width: bounds.width,
  };
}

const SidebarHighlight = ({ host, row, session }: Target) => {
  const [rect, setRect] = useState<ReturnType<typeof measure> | null>(null);

  useLayoutEffect(() => {
    if (!row) {
      setRect(null);
      return;
    }

    const update = () =>
      setRect(row.getClientRects().length ? measure(row, host) : null);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    observer.observe(row);
    return () => observer.disconnect();
  }, [host, row]);

  return (
    <FluidHoverHighlight
      className="rounded-lg bg-fd-accent"
      rect={rect}
      session={session}
    />
  );
};

/** One moving fill across Fumadocs groups, without replacing its tree or links. */
export const DocsSidebarFluidHover = () => {
  const [target, setTarget] = useState<Target | null>(null);

  useEffect(() => {
    const hoverMedia = window.matchMedia(HOVER_QUERY);
    const updateTarget = (node: EventTarget | null) => {
      const row =
        node instanceof Element
          ? node.closest<HTMLElement>("a[href], button[aria-expanded]")
          : null;
      const host = row?.closest(VIEWPORT)?.firstElementChild;
      setTarget((previous) => {
        if (!(row && host instanceof HTMLElement)) {
          return previous?.row ? { ...previous, row: null } : previous;
        }
        if (previous?.row === row) {
          return previous;
        }
        const session = previous?.session ?? 0;
        return {
          host,
          row,
          session:
            previous?.host === host && previous.row ? session : session + 1,
        };
      });
    };
    const pointerOver = (event: PointerEvent) => {
      if (hoverMedia.matches && event.pointerType === "mouse") {
        updateTarget(event.target);
      }
    };
    const pointerOut = (event: PointerEvent) => {
      if (hoverMedia.matches && event.pointerType === "mouse") {
        updateTarget(event.relatedTarget);
      }
    };
    const clear = () => updateTarget(null);

    document.addEventListener("pointerover", pointerOver);
    document.addEventListener("pointerout", pointerOut);
    hoverMedia.addEventListener("change", clear);
    window.addEventListener("blur", clear);
    return () => {
      document.removeEventListener("pointerover", pointerOver);
      document.removeEventListener("pointerout", pointerOut);
      hoverMedia.removeEventListener("change", clear);
      window.removeEventListener("blur", clear);
    };
  }, []);

  return target?.host.isConnected
    ? createPortal(<SidebarHighlight {...target} />, target.host)
    : null;
};
