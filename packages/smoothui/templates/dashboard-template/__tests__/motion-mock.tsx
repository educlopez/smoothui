import type { ReactNode } from "react";

/**
 * Exit animations never finish in jsdom, so `AnimatePresence mode="wait"` would
 * hold the old step on screen forever. Render presence children directly and
 * report reduced motion, so every transition in the template is instant.
 *
 * Use from a test file as:
 * `vi.mock("motion/react", async (load) => (await import("./motion-mock")).mockMotion(load));`
 */
export const mockMotion = async (
  load: () => Promise<typeof import("motion/react")>,
) => {
  const actual = await load();
  return {
    ...actual,
    AnimatePresence: ({ children }: { children?: ReactNode }) => children,
    useReducedMotion: () => true,
  };
};
