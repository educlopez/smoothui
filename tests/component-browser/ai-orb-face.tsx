import { createRoot } from "react-dom/client";
import "../../apps/docs/app/smoothui.css";

const previews = {
  "/": () => import("../../apps/docs/examples/ai-orb-face"),
  "/preview/backplate-composer": () =>
    import("../../apps/docs/examples/backplate-composer"),
  "/preview/detent-dial": () => import("../../apps/docs/examples/detent-dial"),
  "/preview/field-passport": () =>
    import("../../apps/docs/examples/field-passport"),
  "/preview/word-relay": () => import("../../apps/docs/examples/word-relay"),
};

const route = Reflect.get(previews, window.location.pathname) as
  | (typeof previews)[keyof typeof previews]
  | undefined;
const root = document.querySelector("#root");
if (!(root && Object.hasOwn(previews, window.location.pathname) && route)) {
  throw new Error(`Unknown browser fixture: ${window.location.pathname}`);
}
const { default: Example } = await route();
createRoot(root).render(
  <div className="flex min-h-dvh w-full items-center justify-center bg-background p-4 text-foreground">
    <Example />
  </div>,
);
