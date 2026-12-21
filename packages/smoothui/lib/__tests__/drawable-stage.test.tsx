import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EchoBasin from "../../components/echo-basin";
import FacetDrift from "../../components/facet-drift";
import RimePane from "../../components/rime-pane";
import ThermalPrint from "../../components/thermal-print";
import TypeScanner from "../../components/type-scanner";
import { fireEvent, render } from "../../test-utils/render";

describe("HTML Canvas fallback", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  for (const Component of [
    EchoBasin,
    FacetDrift,
    RimePane,
    ThermalPrint,
    TypeScanner,
  ]) {
    it(`${Component.name} leaves one reachable DOM action when the GPU is unavailable`, () => {
      const click = vi.fn();
      const view = render(
        <Component>
          <button type="button" onClick={click}>
            Open record
          </button>
        </Component>,
      );
      const action = view.getByRole("button", { name: "Open record" });
      expect(action).toBeVisible();
      fireEvent.click(action);
      expect(click).toHaveBeenCalledOnce();
      expect(
        view.container.querySelector("canvas")?.parentElement,
      ).toHaveAttribute("aria-hidden", "true");
      expect(view.container.querySelector("[drawable]")).toBeNull();
    });
  }
});
