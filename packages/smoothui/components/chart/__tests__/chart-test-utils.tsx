import { fireEvent } from "@testing-library/react";

const noop = () => undefined;

/**
 * Makes `matchMedia` report `prefers-reduced-motion: reduce`, so every chart renders at rest (reveal at 1, no
 * tweens). Returns a restore function.
 */
export function mockReducedMotion(reduce = true): () => void {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    addEventListener: noop,
    addListener: noop,
    dispatchEvent: () => false,
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    removeEventListener: noop,
    removeListener: noop,
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

/** The keyboard group of an interactive chart. */
export function chartGroup(container: HTMLElement): HTMLElement {
  const group = container.querySelector<HTMLElement>('[role="group"]');
  if (!group) {
    throw new Error("No interactive chart group rendered");
  }
  return group;
}

/** Text of the polite live region. */
export function liveRegionText(container: HTMLElement): string {
  return (
    container.querySelector('[data-slot="chart-live-region"]')?.textContent ??
    ""
  );
}

/** Presses `key` on the chart group. */
export function pressKey(container: HTMLElement, key: string): void {
  fireEvent.keyDown(chartGroup(container), { key });
}

/** Moves the pointer over the plot hit area at `clientX` / `clientY` (the hit area's rect is at 0,0 in jsdom). */
export function hoverPlot(
  container: HTMLElement,
  clientX: number,
  clientY = 10,
): void {
  const hit = container.querySelector('[data-slot="chart-hit-area"]');
  if (!hit) {
    throw new Error("No chart hit area rendered");
  }
  fireEvent.pointerMove(hit, { clientX, clientY });
}

/** Leaves the plot hit area. */
export function leavePlot(container: HTMLElement): void {
  const hit = container.querySelector('[data-slot="chart-hit-area"]');
  if (hit) {
    fireEvent.pointerLeave(hit);
  }
}

/** `count` consecutive days from 1 March 2026, local time. */
export function days(count: number, start = new Date(2026, 2, 2)): Date[] {
  return Array.from(
    { length: count },
    (_, i) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
}
