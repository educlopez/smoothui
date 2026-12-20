import { createRoot } from "react-dom/client";
import AIOrbFaceDemo from "../../apps/docs/examples/ai-orb-face";
import "../../apps/docs/app/smoothui.css";

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Missing browser fixture mount");
}
createRoot(root).render(<AIOrbFaceDemo />);
