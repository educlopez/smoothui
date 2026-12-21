import { type Mock, vi } from "vitest";

/** A WebGL context where every method is a `vi.fn` and every constant is a number. */
export type GlStub = Record<string, Mock> & {
  loseContext: Mock;
} & Record<string, unknown>;

const CONSTANT = /^[A-Z][A-Z0-9_]*$/;

/**
 * Builds a stub WebGL context for the shader reveal. Methods are created on first access, so the renderer can call any
 * of them; `overrides` replace a method's implementation (return null to make a step fail).
 */
export function createGlStub(
  overrides: Record<string, (...args: unknown[]) => unknown> = {},
): GlStub {
  const loseContext = vi.fn();
  const methods = new Map<string, Mock>();
  const base: Record<string, unknown> = {
    drawingBufferHeight: 150,
    drawingBufferWidth: 300,
    loseContext,
  };
  return new Proxy(base, {
    get(target, prop) {
      if (typeof prop !== "string") {
        return;
      }
      if (prop in target) {
        return target[prop];
      }
      if (CONSTANT.test(prop)) {
        return prop.length;
      }
      let fn = methods.get(prop);
      if (!fn) {
        const impl =
          overrides[prop] ??
          (prop === "getExtension"
            ? () => ({ loseContext })
            : () => ({ id: prop }));
        fn = vi.fn(impl);
        methods.set(prop, fn);
      }
      return fn;
    },
  }) as GlStub;
}
