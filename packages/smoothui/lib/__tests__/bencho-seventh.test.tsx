import { afterEach, describe, expect, it, vi } from "vitest";
import AssemblyLoader from "../../components/assembly-loader";
import BowSlider from "../../components/bow-slider";
import FolderCascade from "../../components/folder-cascade";
import HingedPhoto from "../../components/hinged-photo";
import HoldRingButton from "../../components/hold-ring-button";
import LiquidGrip from "../../components/liquid-grip";
import NotchedOption from "../../components/notched-option";
import RippleMesh from "../../components/ripple-mesh";
import RouteMatrix from "../../components/route-matrix";
import { act, fireEvent, render, waitFor } from "../../test-utils/render";

const media = vi.hoisted(() => ({ reduced: true }));
vi.mock("motion/react", async (load) => ({
  ...(await load<typeof import("motion/react")>()),
  useReducedMotion: () => media.reduced,
}));

afterEach(() => {
  media.reduced = true;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const pointer = (
  kind: "pointerdown" | "pointerup" | "pointermove" | "pointercancel",
  element: Element,
  x: number,
  y: number,
) =>
  fireEvent(
    element,
    new PointerEvent(kind, {
      bubbles: true,
      button: 0,
      clientX: x,
      clientY: y,
      isPrimary: true,
      pointerId: 7,
    }),
  );

function canvasHit(element: Element | null) {
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: () => element,
  });
}
function capture(element: Element) {
  Object.defineProperty(element, "setPointerCapture", {
    configurable: true,
    value: vi.fn(),
  });
}

describe("the seventh interaction batch", () => {
  it("keeps a native range and does not commit a cancelled drag", () => {
    const listener = vi.fn();
    const view = render(
      <BowSlider
        defaultValue={29}
        label="Intensity"
        onValueChange={listener}
      />,
    );
    const slider = view.getByRole("slider");
    capture(slider);
    const svg = view.container.querySelector("svg");
    expect(svg).not.toBeNull();
    if (!svg) {
      return;
    }
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 400, 180),
    );
    pointer("pointerdown", slider, 125, 90);
    pointer("pointermove", slider, 282, 153);
    pointer("pointercancel", slider, 282, 153);
    expect(slider).toHaveValue("29");
    expect(listener).not.toHaveBeenCalled();
    pointer("pointerdown", slider, 125, 90);
    pointer("pointermove", slider, 280, 150);
    pointer("pointerup", slider, 280, 150);
    expect(listener).toHaveBeenLastCalledWith(72);
    fireEvent.change(slider, { target: { value: "44" } });
    expect(listener).toHaveBeenLastCalledWith(44);
  });

  it("keeps grip height within bounds and restores it on drag cancellation", () => {
    const view = render(
      <LiquidGrip
        label="Message"
        initialHeight={100}
        minHeight={80}
        maxHeight={136}
        hint="Workspace only"
      />,
    );
    const area = view.getByRole("textbox");
    const grip = view.getByRole("button", { name: "Resize Message" });
    capture(grip);
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    expect(area).toHaveStyle({ height: "116px" });
    pointer("pointerdown", grip, 70, 100);
    pointer("pointermove", grip, 74, 210);
    expect(area).toHaveStyle({ height: "136px" });
    pointer("pointercancel", grip, 74, 210);
    expect(area).toHaveStyle({ height: "116px" });
    expect(area).toHaveAccessibleDescription("Workspace only");
  });

  it("opens a nested folder during one drag and reports the drop without opening another file", () => {
    vi.useFakeTimers();
    const listener = vi.fn();
    const view = render(
      <FolderCascade
        file="December.pdf"
        folder={{
          children: [{ files: ["Earlier.pdf"], name: "Invoices" }],
          name: "Projects",
        }}
        onMove={listener}
      />,
    );
    const source = view.getByRole("button", { name: "Move December.pdf" });
    const root = view.getByRole("button", { name: "Open Projects" });
    capture(source);
    try {
      canvasHit(root);
      pointer("pointerdown", source, 200, 100);
      pointer("pointermove", source, 205, 20);
      act(() => vi.advanceTimersByTime(280));
      const child = view.getByRole("button", { name: "Invoices" });
      canvasHit(child);
      pointer("pointermove", source, 155, 40);
      act(() => vi.advanceTimersByTime(280));
      expect(view.getByText("Earlier.pdf")).toBeInTheDocument();
      pointer("pointerup", source, 155, 40);
      expect(listener).toHaveBeenCalledWith(["Projects", "Invoices"]);
      expect(view.getByRole("status")).toHaveTextContent("December.pdf moved");
    } finally {
      Reflect.deleteProperty(document, "elementFromPoint");
    }
  });

  it("moves by checkbox semantics rather than treating the badge as a separate action", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    const onChange = vi.fn();
    const view = render(
      <NotchedOption
        label="Extended coverage"
        description="Two more years."
        price="$49"
        onChange={onChange}
      />,
    );
    const option = view.getByRole("checkbox");
    const line = view.container.querySelector("[data-notch-outline] path");
    const before = line?.getAttribute("d");
    fireEvent.click(option);
    expect(option).toBeChecked();
    expect(onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(line?.getAttribute("d")).not.toBe(before));
    fireEvent.click(option);
    expect(option).not.toBeChecked();
  });

  it("keeps the photo identity during a short cancelled move and advances after closure", () => {
    const view = render(
      <HingedPhoto
        cover={{ image: <span />, label: "Cover" }}
        photos={[
          { image: <span />, label: "Canyon" },
          { image: <span />, label: "Coast" },
        ]}
      />,
    );
    const control = view.getByRole("button", { name: "Open photo" });
    const leaf =
      view.container.querySelector("[data-hinged-grab]")?.parentElement;
    if (leaf) {
      Object.defineProperty(leaf, "offsetWidth", {
        configurable: true,
        get: () => 200,
      });
    }
    capture(control);
    fireEvent.click(control);
    expect(control).toHaveAccessibleName("Close photo");
    expect(view.getByRole("status")).toHaveTextContent("Canyon");
    pointer("pointerdown", control, 120, 100);
    pointer("pointermove", control, 175, 100);
    pointer("pointercancel", control, 175, 100);
    expect(view.getByRole("status")).toHaveTextContent("Canyon");
    fireEvent.keyDown(control, { key: "Enter" });
    fireEvent.click(control);
    fireEvent.click(control);
    expect(view.getByRole("status")).toHaveTextContent("Coast");
  });

  it("runs timed confirmation once without accepting a tap", () => {
    vi.useFakeTimers();
    const handler = vi.fn();
    const view = render(
      <HoldRingButton icon={<span />} onHoldComplete={handler}>
        Open
      </HoldRingButton>,
    );
    const button = view.getByRole("button");
    capture(button);
    fireEvent.click(button);
    expect(handler).not.toHaveBeenCalled();
    pointer("pointerdown", button, 20, 20);
    arm(220);
    pointer("pointerup", button, 20, 20);
    expect(handler).not.toHaveBeenCalled();
    fireEvent.keyDown(button, { key: " " });
    arm(1060);
    expect(handler).toHaveBeenCalledOnce();
    fireEvent.keyUp(button, { key: " " });
    expect(button).toHaveAttribute("data-holding", "false");
  });

  it("switches routing shares and uses static SVG for reduced motion", () => {
    const listener = vi.fn();
    const profiles = [
      { id: "a", label: "Cost", price: "$0.02", shares: [100, 0] },
      { id: "b", label: "Quality", price: "$0.06", shares: [20, 80] },
    ];
    const view = render(
      <RouteMatrix
        models={["Flash", "Pro"]}
        profiles={profiles}
        onProfileChange={listener}
      />,
    );
    fireEvent.click(view.getByRole("button", { name: "Quality" }));
    expect(listener).toHaveBeenCalledWith(profiles[1]);
    expect(view.getByText("80%")).toBeVisible();
    expect(view.container.querySelector("animateMotion")).toBeNull();
  });

  it("keeps two brick sizes, a stable status, and a resettable wireframe", () => {
    const view = render(
      <AssemblyLoader messages={["Assembling", "Finishing"]} />,
    );
    expect(
      view.container.querySelectorAll('[data-stud-count="2"]'),
    ).toHaveLength(2);
    expect(view.getByRole("status")).toHaveTextContent("Assembling");
    view.rerender(
      <AssemblyLoader
        messages={["Assembling"]}
        pieces="square"
        active={false}
      />,
    );
    expect(
      view.container.querySelectorAll('[data-stud-count="4"]'),
    ).toHaveLength(3);
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    media.reduced = false;
    const callbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((f) => {
      callbacks.push(f);
      return callbacks.length;
    });
    const mesh = render(<RippleMesh />);
    expect(mesh.container.querySelector("output, [aria-live]")).toBeNull();
    expect(mesh.container.querySelector("figcaption")).toHaveTextContent(
      "Wave height 00 px",
    );
    const line = mesh.container.querySelector("path");
    const flat = line?.getAttribute("d");
    const frame = callbacks.at(-1);
    act(() => frame?.(performance.now() + 800));
    expect(line?.getAttribute("d")).not.toBe(flat);
    mesh.rerender(<RippleMesh running={false} />);
    expect(line?.getAttribute("d")).toBe(flat);
  });
});

function arm(time: number) {
  act(() => vi.advanceTimersByTime(time));
}
