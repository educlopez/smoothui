import { afterEach, describe, expect, it, vi } from "vitest";
import AnatomyDeck from "../../components/anatomy-deck";
import AttachmentFill from "../../components/attachment-fill";
import BackplateComposer from "../../components/backplate-composer";
import CornerTabs from "../../components/corner-tabs";
import DockLedger from "../../components/dock-ledger";
import LinkedColumns from "../../components/linked-columns";
import PaperToss from "../../components/paper-toss";
import PrismMosaic from "../../components/prism-mosaic";
import { prismProgram } from "../../components/prism-mosaic/shader";
import StepLayers from "../../components/step-layers";
import VelocityPrints from "../../components/velocity-prints";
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

function pointer(
  element: Element,
  type: string,
  x: number,
  y: number,
  time = 0,
) {
  const event = new PointerEvent(type, {
    bubbles: true,
    button: 0,
    clientX: x,
    clientY: y,
    isPrimary: true,
    pointerId: 7,
    pointerType: "mouse",
  });
  Object.defineProperty(event, "timeStamp", { value: time });
  fireEvent(element, event);
}

function capture(element: Element) {
  Object.defineProperty(element, "setPointerCapture", { value: vi.fn() });
}

const widthOf = (element: Element) =>
  (element as HTMLElement).style.getPropertyValue("--linked-width");

function frames() {
  const queue: FrameRequestCallback[] = [];
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    queue.push(callback);
    return queue.length;
  });
  return (time: number) => {
    const current = queue.splice(0);
    act(() => {
      for (const callback of current) {
        callback(time);
      }
    });
  };
}

describe("the eighth interaction batch", () => {
  it("reports thumbnail progress, clamps invalid progress and restores focus after removing the file", async () => {
    const onRemove = vi.fn();
    const entries = [
      { id: "mountain", name: "Mountain", progress: 0.42, thumbnail: <span /> },
      { id: "note", name: "Notes", progress: 4 },
      {
        id: "bad",
        name: "Failed",
        progress: Number.NaN,
        status: "error" as const,
      },
    ];
    const view = render(
      <AttachmentFill attachments={entries} onRemove={onRemove} />,
    );
    expect(view.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "42",
    );
    expect(view.getByText("Notes, Uploaded")).toBeInTheDocument();
    expect(view.getByText("Failed, Upload failed")).toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Remove Mountain" }), {
      detail: 0,
    });
    expect(onRemove).toHaveBeenLastCalledWith(entries[0]);
    view.rerender(
      <AttachmentFill attachments={entries.slice(1)} onRemove={onRemove} />,
    );
    await waitFor(() =>
      expect(view.getByRole("button", { name: "Remove Notes" })).toHaveFocus(),
    );
  });

  it("moves the same composer over the tray and reports approval changes", async () => {
    const onConnect = vi.fn(),
      onPickProject = vi.fn(),
      onApprovalChange = vi.fn(),
      onAttach = vi.fn();
    const view = render(
      <BackplateComposer
        onConnect={onConnect}
        onPickProject={onPickProject}
        onAttach={onAttach}
        onApprovalChange={onApprovalChange}
      />,
    );
    const body = view.container.querySelector("[data-composer-body]");
    fireEvent.click(view.getByRole("button", { name: "Add attachments" }));
    fireEvent.click(view.getByRole("button", { name: "Connect apps" }), {
      detail: 0,
    });
    expect(onAttach).toHaveBeenCalledOnce();
    expect(onConnect).toHaveBeenCalledOnce();
    const project = view.getByRole("button", { name: "Select a project" });
    await waitFor(() => expect(project).toHaveFocus());
    fireEvent.click(project);
    expect(onPickProject).toHaveBeenCalledOnce();
    expect(view.container.querySelector("[data-composer-body]")).toBe(body);
    expect(body).toHaveStyle(
      "transform: translateY(calc(var(--tray-depth) * 1))",
    );
    const approval = view.getByRole("button", { name: "Request approval" });
    fireEvent.click(approval);
    expect(approval).toHaveAttribute("aria-pressed", "false");
    expect(view.getByText("Unrestricted access")).toBeInTheDocument();
    fireEvent.click(approval);
    expect(onApprovalChange.mock.calls).toEqual([[false], [true]]);
  });

  it("changes all columns, returns to the previous detent on cancel and supports the keyboard", async () => {
    const view = render(
      <LinkedColumns
        columns={[
          {
            content: <div>A</div>,
            description: "A",
            id: "notes",
            title: "Notes",
          },
          {
            content: <div>B</div>,
            description: "B",
            id: "links",
            title: "Links",
          },
        ]}
        widths={[130, 170, 210]}
        defaultWidth={170}
      />,
    );
    const track = view.container.querySelector("[data-linked-columns]");
    if (!track) {
      throw new Error("Missing shared rail");
    }
    const grip = view.getByRole("button", {
      name: "Resize all columns at Notes",
    });
    capture(grip);
    const change = (value: string) =>
      waitFor(() => expect(widthOf(track)).toBe(value));
    pointer(grip, "pointerdown", 200, 80);
    pointer(grip, "pointermove", 228, 80);
    await change("198px");
    pointer(grip, "pointercancel", 228, 80);
    await change("170px");
    pointer(grip, "pointerdown", 200, 80);
    pointer(grip, "pointermove", 233, 80);
    pointer(grip, "pointerup", 233, 80);
    await change("210px");
    fireEvent.keyDown(grip, { key: "ArrowLeft" });
    await change("170px");
  });

  it("offers a nested dock list with anchored shortcut text and escape focus", async () => {
    const onSelect = vi.fn();
    const first = { icon: <span />, id: "home", label: "Home" };
    const child = { icon: <span />, id: "notes", label: "Notes" };
    const branch = {
      children: [child],
      icon: <span />,
      id: "work",
      label: "Work",
    };
    const view = render(
      <DockLedger
        shortcuts={[first, branch]}
        menu={[first, branch]}
        onSelect={onSelect}
      />,
    );
    const shortcut = view.getByRole("button", { name: "Home" });
    vi.spyOn(shortcut, "getBoundingClientRect").mockReturnValue(
      new DOMRect(25, 0, 36, 36),
    );
    pointer(shortcut, "pointerover", 48, 19);
    expect(view.container.querySelector("[data-dock-tip]")).toHaveTextContent(
      "Home",
    );
    pointer(shortcut, "pointerout", 51, 23);
    fireEvent.click(shortcut, { detail: 1 });
    expect(onSelect).toHaveBeenCalledWith(first);
    const more = view.getByRole("button", { name: "More" });
    fireEvent.focus(more);
    fireEvent.click(more, { detail: 0 });
    const menu = await view.findByRole("group", { name: "Dock destinations" });
    const [, work] = menu.querySelectorAll("button");
    if (!work) {
      throw new Error("Missing sublist");
    }
    fireEvent.click(work, { detail: 0 });
    const back = await view.findByRole("button", { name: "Back" });
    fireEvent.keyDown(back, { key: "Escape" });
    const home = await view.findByRole("button", { name: "Home" });
    fireEvent.keyDown(home, { key: "Escape" });
    await waitFor(() =>
      expect(view.getByRole("button", { name: "More" })).toHaveFocus(),
    );
    fireEvent.click(view.getByRole("button", { name: "More" }), { detail: 1 });
    pointer(document.body, "pointerdown", 1, 1);
    await waitFor(() =>
      expect(
        view.queryByRole("group", { name: "Dock destinations" }),
      ).toBeNull(),
    );
  });

  it("keeps layers mounted when they separate and optically advances the selected step", () => {
    const part = { content: <p>Card</p>, id: "face", label: "Front" };
    const view = render(<AnatomyDeck parts={[part]} />);
    const panel = view.getByText("Card");
    fireEvent.click(view.getByRole("button", { name: "Explode" }));
    expect(view.getByRole("button", { name: "Assemble" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(view.getByText("Card")).toBe(panel);
    fireEvent.click(view.getByRole("button", { name: "Assemble" }));
    expect(view.getByRole("button", { name: "Explode" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    const steps = [
      { ...part, mark: <span /> },
      { ...part, id: "base", label: "Base", mark: <span /> },
    ];
    view.rerender(<StepLayers steps={steps} activeIndex={0} />);
    expect(view.container.querySelector("figcaption")).toHaveTextContent(
      "Front",
    );
    view.rerender(<StepLayers steps={steps} activeIndex={1} />);
    expect(view.container.querySelector("figcaption")).toHaveTextContent(
      "Base",
    );
  });

  it("navigates curved tabs by keyboard or touch and reports the active entry", () => {
    const change = vi.fn();
    const items = [
      { content: <p>Notebook</p>, id: "a", label: "Notes" },
      { content: <p>Travel</p>, id: "b", label: "Journal" },
      { content: <p>Tracks</p>, id: "c", label: "The winding track" },
    ];
    const view = render(
      <CornerTabs items={items} defaultValue="b" onValueChange={change} />,
    );
    const journal = view.getByRole("tab", { name: "Journal" });
    expect(journal).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(journal, { key: "End" });
    const corner = view.getByRole("tab", { name: "The winding track" });
    expect(corner).toHaveFocus();
    expect(view.getByRole("tabpanel")).toHaveTextContent("Tracks");
    fireEvent.keyDown(corner, { key: "Home" });
    fireEvent.keyDown(view.getByRole("tab", { name: "Notes" }), {
      key: "ArrowUp",
    });
    fireEvent.keyDown(corner, { key: "ArrowDown" });
    pointer(journal, "pointerover", 10, 10);
    pointer(journal, "pointerout", 15, 15);
    fireEvent.click(journal);
    expect(change.mock.calls).toEqual([["c"], ["a"], ["c"], ["a"], ["b"]]);
    view.rerender(<CornerTabs items={[]} />);
    expect(view.queryByRole("tablist")).toBeNull();
  });

  it("pans with a keyboard and restores the drag origin after pointer cancellation", () => {
    const view = render(
      <PrismMosaic
        tiles={[
          {
            alt: "Lake",
            aspectRatio: 1,
            id: "one",
            src: "/lake",
            width: 30,
            x: 1,
            y: 4,
          },
        ]}
      />,
    );
    const mosaic = view.getByRole("region");
    expect(view.getByAltText("Lake")).toBeVisible();
    capture(mosaic);
    Object.defineProperty(mosaic, "clientWidth", { value: 400 });
    Object.defineProperty(mosaic, "clientHeight", { value: 300 });
    fireEvent.keyDown(mosaic, { key: "ArrowRight" });
    fireEvent.keyDown(mosaic, { key: "ArrowDown" });
    expect(mosaic).toHaveAttribute("data-pan", "0.045,0.045");
    pointer(mosaic, "pointerdown", 100, 80);
    pointer(mosaic, "pointermove", 240, 150);
    expect(mosaic).toHaveAttribute("data-pan", "0.300,0.260");
    pointer(mosaic, "pointercancel", 240, 150);
    pointer(mosaic, "lostpointercapture", 240, 150);
    expect(mosaic).toHaveAttribute("data-pan", "0.045,0.045");
    fireEvent.keyDown(mosaic, { key: "ArrowLeft" });
    fireEvent.keyDown(mosaic, { key: "ArrowUp" });
    expect(mosaic).toHaveAttribute("data-pan", "0.000,0.000");
  });

  it("returns a stationary release and confirms a reduced-motion throw with Undo", async () => {
    const onDiscard = vi.fn(),
      onUndo = vi.fn();
    const view = render(
      <PaperToss fileName="Draft.png" onDiscard={onDiscard} onUndo={onUndo} />,
    );
    const file = view.getByRole("button", {
      name: "Toss Draft.png into the bin",
    });
    capture(file);
    pointer(file, "pointerdown", 136, 233, 0);
    pointer(file, "pointermove", 212, 131, 45);
    pointer(file, "pointerup", 212, 131, 260);
    expect(onDiscard).not.toHaveBeenCalled();
    expect(view.getByText("0 misses")).toBeInTheDocument();
    fireEvent.click(file, { detail: 0 });
    expect(onDiscard).not.toHaveBeenCalled();
    fireEvent.click(file, { detail: 0 });
    expect(onDiscard).toHaveBeenCalledOnce();
    fireEvent.click(await view.findByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(
        view.getByRole("button", { name: "Toss Draft.png into the bin" }),
      ).toHaveFocus(),
    );
  });

  it("uploads the optical atlas and frees the program and texture on disposal", () => {
    const canvas = document.createElement("canvas");
    Object.defineProperty(canvas, "getContext", {
      configurable: true,
      value: () => null,
    });
    expect(prismProgram(canvas)).toBeNull();
    const gl = {
      attachShader: vi.fn(),
      bindTexture: vi.fn(),
      compileShader: vi.fn(),
      createProgram: vi.fn(() => ({})),
      createShader: vi.fn(() => ({})),
      createTexture: vi.fn(() => ({})),
      deleteProgram: vi.fn(),
      deleteShader: vi.fn(),
      deleteTexture: vi.fn(),
      drawArrays: vi.fn(),
      getProgramParameter: vi.fn(() => true),
      getShaderParameter: vi.fn(() => true),
      getUniformLocation: vi.fn(),
      linkProgram: vi.fn(),
      shaderSource: vi.fn(),
      texImage2D: vi.fn(),
      texParameteri: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      useProgram: vi.fn(),
      viewport: vi.fn(),
    };
    Object.defineProperty(canvas, "getContext", { value: () => gl });
    const program = prismProgram(canvas);
    expect(program).not.toBeNull();
    const scene = document.createElement("canvas");
    program?.upload(scene);
    program?.render(1.25);
    program?.dispose();
    expect(gl.texImage2D.mock.calls).toHaveLength(1);
    expect(gl.uniform1f).toHaveBeenCalledWith(undefined, 1.25);
    expect(gl.deleteTexture).toHaveBeenCalledOnce();
    expect(gl.deleteProgram).toHaveBeenCalledOnce();
    gl.getShaderParameter.mockReturnValue(false);
    expect(prismProgram(canvas)).toBeNull();
  });

  it("warps a visible print while scrolling, then restores its original pixels", () => {
    media.reduced = false;
    const frame = frames();
    const context = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      setTransform: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    for (const [key, value] of [
      ["naturalWidth", 80],
      ["naturalHeight", 60],
      ["offsetWidth", 75],
      ["offsetHeight", 54],
      ["clientWidth", 480],
      ["clientHeight", 360],
    ] as const) {
      vi.spyOn(
        key.startsWith("natural")
          ? HTMLImageElement.prototype
          : HTMLElement.prototype,
        key,
        "get",
      ).mockReturnValue(value);
    }
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
      true,
    );
    const view = render(
      <VelocityPrints photos={[{ alt: "Lake", src: "/lake" }]} />,
    );
    const viewport = view.getByRole("region");
    viewport.scrollTop = 6;
    fireEvent.scroll(viewport);
    const origin = performance.now();
    frame(origin + 16);
    expect(context.drawImage).toHaveBeenCalled();
    expect(
      Number(view.container.querySelector("canvas")?.dataset.bend),
    ).not.toBe(0);
    for (let i = 2; i < 70; i++) {
      frame(origin + 16 * i);
    }
    expect(view.container.querySelector("canvas")).toHaveAttribute(
      "data-bend",
      "0",
    );
    view.unmount();
  });
});
