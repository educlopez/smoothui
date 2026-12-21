import { afterEach, describe, expect, it, vi } from "vitest";
import CertificateStack from "../../components/certificate-stack";
import DetentPicker from "../../components/detent-picker";
import FieldTrace from "../../components/field-trace";
import FilamentTimer from "../../components/filament-timer";
import InvoicePleat from "../../components/invoice-pleat";
import MeasureLens from "../../components/measure-lens";
import PhotoReflow from "../../components/photo-reflow";
import PixelCascade from "../../components/pixel-cascade";
import RailDrawer from "../../components/rail-drawer";
import StretchStepper from "../../components/stretch-stepper";
import { act, fireEvent, render, waitFor } from "../../test-utils/render";

const preferences = vi.hoisted(() => ({ reduced: true }));
vi.mock("motion/react", async (load) => ({
  ...(await load<typeof import("motion/react")>()),
  useReducedMotion: () => preferences.reduced,
}));

afterEach(() => {
  preferences.reduced = true;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Bencho sixth catalogue", () => {
  it("uses accessible drum labels without exposing decorative icon labels", () => {
    const onChange = vi.fn();
    const view = render(
      <DetentPicker
        label="Model"
        onChange={onChange}
        options={[
          {
            icon: <span data-testid="ash-mark">Mark</span>,
            id: "ash",
            label: "Ash",
          },
          { id: "oak", label: "Oak" },
        ]}
      />,
    );
    const slider = view.getByRole("slider", { name: "Model" });
    expect(
      view.getByTestId("ash-mark").closest('[aria-hidden="true"]'),
    ).not.toBeNull();
    fireEvent.change(slider, { target: { value: 1 } });
    expect(slider).toHaveAttribute("aria-valuetext", "Oak");
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("routes only requested validation targets with independent endpoints", () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    const children = (
      <>
        <span data-trace-target="email">Email</span>
        <span data-trace-target="terms">Terms</span>
        <span data-trace-origin="">Continue</span>
      </>
    );
    const view = render(
      <FieldTrace targets={["email", "terms"]}>{children}</FieldTrace>,
    );
    expect(
      view.container.querySelectorAll("[data-trace-routes] path"),
    ).toHaveLength(2);
    view.rerender(<FieldTrace targets={["terms"]}>{children}</FieldTrace>);
    expect(
      view.container.querySelector('[data-trace-routes] path[d*=" 17,"]'),
    ).not.toBeNull();
  });

  it("presents the real certificate content and restarts the paper on replay", () => {
    const props = {
      date: "14 December 2026",
      issuer: "Fieldwork Press",
      name: "Edu Calvo",
      portrait: <span data-testid="portrait" />,
    };
    const view = render(<CertificateStack {...props} />);
    expect(view.getByText("Edu Calvo")).toBeVisible();
    expect(view.getByTestId("portrait")).toBeInTheDocument();
    const paper = view.container.querySelector("[data-certificate-paper]");
    expect(
      view.container.querySelector('[data-certificate-state="settled"]'),
    ).not.toBeNull();
    view.rerender(<CertificateStack {...props} replayKey={1} />);
    expect(view.container.querySelector("[data-certificate-paper]")).not.toBe(
      paper,
    );
  });

  it("opens a reduced-motion invoice, exposes a download and returns focus", async () => {
    const view = render(
      <InvoicePleat
        downloadUrl="/example.pdf"
        invoiceNumber="001"
        items={[{ label: "Studio", value: "€25.00" }]}
        total="€25.00"
        portrait={<span data-testid="invoice-portrait" />}
      />,
    );
    const trigger = view.getByRole("button", { name: "Get invoice" });
    fireEvent.click(trigger);
    const dialog = view.getByRole("dialog");
    expect(
      view.getByRole("link", { name: "Download invoice" }),
    ).toHaveAttribute("href", "/example.pdf");
    expect(
      dialog.querySelector(
        '[data-invoice-flat] [data-testid="invoice-portrait"]',
      ),
    ).not.toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Close invoice" }));
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("advances timer values and pauses the lamp frame loop", () => {
    preferences.reduced = false;
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frame = callback;
      return 13;
    });
    const cancel = vi.spyOn(window, "cancelAnimationFrame");
    const now = performance.now();
    const view = render(<FilamentTimer startAt={59} />);
    expect(view.getByText("0:59")).toBeVisible();
    act(() => frame?.(now + 1200));
    expect(view.getByText("1:00")).toHaveAttribute("datetime", "PT60S");
    view.rerender(<FilamentTimer running={false} />);
    expect(cancel).toHaveBeenCalledWith(13);
  });

  it("shows layout measurements on keyboard activation and clears them on Escape", () => {
    const view = render(
      <MeasureLens>
        <span data-measure-lens="Card">Card</span>
      </MeasureLens>,
    );
    const lens = view.getByRole("button", { name: /Measure the layout/ });
    const display = view.getByText("Card");
    vi.spyOn(lens, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 300, 240),
    );
    vi.spyOn(display, "getBoundingClientRect").mockReturnValue(
      new DOMRect(20, 20, 110, 75),
    );
    fireEvent.click(lens, { detail: 0 });
    expect(
      view.container.querySelector("[data-measure-window]"),
    ).not.toBeNull();
    fireEvent.keyDown(lens, { key: "Escape" });
    expect(view.container.querySelector("[data-measure-window]")).toBeNull();
  });

  it("switches gallery layout and returns focus to the revealed photo", async () => {
    const view = render(
      <PhotoReflow
        photos={[{ id: "lake", image: <span>Photo</span>, label: "The lake" }]}
      />,
    );
    const layout = view.getByRole("button", { name: "Feature" });
    fireEvent.click(layout);
    expect(layout).toHaveAttribute("aria-pressed", "true");
    const tile = view.getByRole("button", { name: "The lake" });
    fireEvent.click(tile);
    fireEvent.click(view.getByRole("button", { name: "Close photo" }));
    await waitFor(() =>
      expect(view.getByRole("button", { name: "The lake" })).toHaveFocus(),
    );
  });

  it("selects pixel menu entries independently of the visual treatment", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const onValueChange = vi.fn();
    const view = render(
      <PixelCascade
        onValueChange={onValueChange}
        options={[
          { label: "First", value: "first" },
          { label: "Second", value: "second" },
        ]}
      />,
    );
    const select = view.getByRole("combobox");
    fireEvent.keyDown(select, { key: "ArrowDown" });
    expect(select).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(select, { key: "Enter" });
    expect(select).toHaveTextContent("Second");
    expect(onValueChange).toHaveBeenCalledWith("second");
    fireEvent.click(select);
    fireEvent.pointerDown(document.body);
    expect(select).toHaveAttribute("aria-expanded", "false");
  });

  it("opens the rail on focus and forwards page navigation", () => {
    const onNavigate = vi.fn();
    const view = render(
      <RailDrawer
        items={[{ icon: null, label: "Library", pages: ["Collections"] }]}
        onNavigate={onNavigate}
      />,
    );
    const library = view.getByRole("button", { name: "Library" });
    fireEvent.focus(library);
    const collections = view.getByRole("button", { name: "Collections" });
    fireEvent.click(collections);
    expect(onNavigate).toHaveBeenCalledWith("Collections");
    expect(library).toHaveAttribute("aria-expanded", "false");
  });

  it("clamps signed steps to configured minimum and maximum", () => {
    const onValueChange = vi.fn();
    const view = render(
      <StretchStepper
        defaultValue={2}
        min={2}
        max={3}
        onValueChange={onValueChange}
      />,
    );
    const value = () => view.getByRole("button", { name: /^Current value:/ });
    fireEvent.keyDown(value(), { key: "ArrowRight" });
    expect(value()).toHaveAccessibleName("Current value: 3");
    fireEvent.keyDown(value(), { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(value(), { key: "ArrowLeft" });
    expect(value()).toHaveAccessibleName("Current value: 2");
  });
});
