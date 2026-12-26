import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { expect, test, vi } from "vitest";
import CiteDeck from "../../components/cite-deck";
import DetentDial from "../../components/detent-dial";
import FlowHint from "../../components/flow-hint";
import PhaseLedger from "../../components/phase-ledger";
import PocketCards from "../../components/pocket-cards";
import RatioFrame from "../../components/ratio-frame";
import SoftDock from "../../components/soft-dock";
import SpectralPass from "../../components/spectral-pass";
import TransferDial from "../../components/transfer-dial";
import UndoRow from "../../components/undo-row";

test("inline citations can be held, paged, and dismissed without replacing the sentence", () => {
  render(
    <CiteDeck
      sections={[
        {
          sources: [
            {
              excerpt: "A first excerpt",
              href: "https://example.com/first",
              publisher: "Atlas",
              title: "First study",
            },
            {
              excerpt: "A second excerpt",
              href: "https://example.com/second",
              publisher: "Field notes",
              title: "Second study",
            },
          ],
          text: "Design builds on evidence.",
        },
      ]}
    />,
  );
  expect(screen.getByText("Design builds on evidence.")).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", {
      name: "Atlas: First study, and 1 more source",
    }),
  );
  expect(
    screen.getByRole("link", { name: /example.com\/first/ }),
  ).toHaveAttribute("href", "https://example.com/first");
  fireEvent.click(screen.getByRole("button", { name: "Next source" }));
  expect(screen.getByText("Second study")).toBeInTheDocument();
  expect(
    screen.getByText("Source 2 of 2: Field notes, Second study"),
  ).toBeInTheDocument();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.getByRole("button", { name: /Atlas/ })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("a paragraph without citations has no empty source control", () => {
  render(<CiteDeck sections={[{ text: "No citations." }]} />);
  expect(screen.queryByRole("button")).toBeNull();
});

test("phase-range changes replace the underlying plot data", () => {
  const ranges = [
    {
      id: "day",
      label: "Day",
      nights: [{ date: "Mon", minutes: [40, 45, 230, 30] as const }],
      period: "Last night",
      score: 89,
      timeline: [0, 1, 2, 3],
    },
    {
      id: "week",
      label: "Week",
      nights: [
        { date: "Mon", minutes: [40, 45, 230, 30] as const },
        { date: "Tue", minutes: [90, 80, 240, 40] as const },
      ],
      period: "This week",
      score: 84,
    },
  ];
  const onRangeChange = vi.fn();
  render(<PhaseLedger onRangeChange={onRangeChange} ranges={ranges} />);
  expect(screen.getByText("Last night")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Week" }));
  expect(screen.getByText("This week")).toBeInTheDocument();
  expect(onRangeChange).toHaveBeenCalledWith(ranges[1]);
  fireEvent.keyDown(
    screen.getByRole("region", { name: "Sleep stage timeline" }),
    { key: "ArrowRight" },
  );
});

test("pocket cards preview first and commit the same selected card on a second activation", () => {
  const card = {
    balance: "€240",
    color: "var(--color-info)",
    digits: "1420",
    id: "studio",
    ink: "var(--color-info-foreground)",
    title: "Studio",
  };
  const onSelect = vi.fn();
  render(<PocketCards cards={[card]} onSelect={onSelect} />);
  const button = screen.getByRole("button", { name: /Studio/ });
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(onSelect).toHaveBeenCalledWith(card);
});

test("dock and hint report selection without treating focus alone as a commit", () => {
  const selectDock = vi.fn(),
    selectHint = vi.fn();
  render(
    <>
      <SoftDock
        items={[{ icon: <span />, id: "dock", text: "Workspace" }]}
        onSelect={selectDock}
      />
      <FlowHint
        items={[
          { icon: <span />, id: "hint", label: "Activity", shortcut: "2" },
        ]}
        onSelect={selectHint}
      />
    </>,
  );
  const dock = screen.getByRole("button", { name: "Workspace" });
  const hint = screen.getByRole("button", { name: "Activity" });
  fireEvent.focus(hint);
  expect(selectHint).not.toHaveBeenCalled();
  fireEvent.click(hint);
  fireEvent.click(dock);
  expect(selectHint).toHaveBeenCalledWith("hint");
  expect(selectDock).toHaveBeenCalledWith("dock");
});

test("transfer progress exposes running, cancel and completion states", () => {
  const cancel = vi.fn(),
    start = vi.fn();
  const result = render(
    <TransferDial
      label="Field archive"
      onCancel={cancel}
      onStart={start}
      progress={54.5}
      running
      transferred="0.6 GB"
    />,
  );
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "54",
  );
  fireEvent.click(screen.getByRole("button", { name: "Cancel download" }));
  expect(cancel).toHaveBeenCalledOnce();
  result.rerender(
    <TransferDial
      label="Field archive"
      onStart={start}
      progress={110}
      transferred="1 GB"
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Downloaded");
  fireEvent.click(screen.getByRole("button", { name: "Restart download" }));
  expect(start).toHaveBeenCalledOnce();
});

test("the spectral sleeve gates the member commit without WebGL", async () => {
  const canvas = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  const members = [
    {
      id: "r",
      name: "Rae",
      number: "1",
      portrait: "/rae.webp",
      title: "Archivist",
    },
    { id: "q", name: "Quinn", number: "2", title: "Editor" },
  ];
  const onSelect = vi.fn();
  try {
    render(
      <SpectralPass
        collection="Field Archive"
        members={members}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Quinn" }));
    expect(onSelect).not.toHaveBeenCalled();
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(members[1]), {
      timeout: 2000,
    });
    expect(
      screen.getByRole("region", { name: "Field Archive" }),
    ).toHaveAttribute("data-spectral-busy", "true");
  } finally {
    canvas.mockRestore();
  }
});

test("undo prevents deletion until the time window finishes", () => {
  vi.useFakeTimers();
  const file = {
    description: "Updated today",
    id: "sheet",
    label: "Contact sheet",
  };
  const onRemove = vi.fn();
  try {
    render(<UndoRow files={[file]} onRemove={onRemove} undoMs={800} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Contact sheet" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    act(() => vi.advanceTimersByTime(850));
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Contact sheet" }),
    );
    act(() => vi.advanceTimersByTime(850));
    expect(onRemove).toHaveBeenCalledWith(file);
  } finally {
    vi.useRealTimers();
  }
});

test("detents expose Home and End and ratio controls apply a concrete size", () => {
  const modes = [
    { description: "Fast", id: "quick", label: "Quick" },
    {
      description: "Detailed",
      id: "research",
      label: "Research",
      latency: "2 min",
      useCase: "Reports",
    },
  ];
  const onModeChange = vi.fn(),
    onSizeChange = vi.fn();
  render(
    <>
      <DetentDial modes={modes} onModeChange={onModeChange} />
      <RatioFrame
        initial={{ height: 800, width: 800 }}
        onSizeChange={onSizeChange}
      />
    </>,
  );
  const grip = screen.getByRole("slider");
  fireEvent.keyDown(grip, { key: "End" });
  expect(grip).toHaveAttribute("aria-valuetext", "Research");
  expect(onModeChange).toHaveBeenCalledWith(modes[1]);
  fireEvent.keyDown(grip, { key: "Home" });
  expect(grip).toHaveAttribute("aria-valuetext", "Quick");

  fireEvent.click(screen.getByRole("button", { name: "16:9" }));
  expect(onSizeChange).toHaveBeenCalledWith({ height: 450, width: 800 });
  const lock = screen.getByRole("button", { name: "Lock aspect ratio" });
  fireEvent.click(lock);
  expect(lock).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(lock);
  expect(lock).toHaveAttribute("aria-pressed", "true");
  const width = screen.getByLabelText("Width");
  fireEvent.change(width, { target: { value: "1600" } });
  fireEvent.blur(width);
  expect(onSizeChange).toHaveBeenLastCalledWith({ height: 900, width: 1600 });
});
