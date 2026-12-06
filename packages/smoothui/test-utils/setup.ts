import "@testing-library/jest-dom/vitest";
import "vitest-axe/extend-expect";

const noop = () => undefined;

// Polyfill matchMedia for jsdom
Object.defineProperty(window, "matchMedia", {
  value: (query: string) => ({
    addEventListener: noop,
    addListener: noop,
    dispatchEvent: () => false,
    matches: false,
    media: query,
    onchange: null,
    removeEventListener: noop,
    removeListener: noop,
  }),
  writable: true,
});

// Polyfill ResizeObserver for jsdom
class ResizeObserverStub {
  observe = noop;
  unobserve = noop;
  disconnect = noop;
}
globalThis.ResizeObserver ??=
  ResizeObserverStub as unknown as typeof ResizeObserver;

// Polyfill IntersectionObserver for jsdom
class IntersectionObserverStub {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds: readonly number[] = [0];
  observe = noop;
  unobserve = noop;
  disconnect = noop;
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}
globalThis.IntersectionObserver ??=
  IntersectionObserverStub as unknown as typeof IntersectionObserver;
