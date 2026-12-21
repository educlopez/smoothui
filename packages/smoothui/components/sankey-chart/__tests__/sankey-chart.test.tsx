import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen, waitFor } from "../../../test-utils/render";
import SankeyChart, {
  nextSankeyItem,
  type SankeyActiveItem,
  type SankeyChartProps,
  SankeyLink,
  type SankeyLinkProps,
  SankeyNode,
  type SankeyNodeProps,
  SankeyTooltip,
  type SankeyTooltipProps,
  useSankey,
} from "../index";
import { computeSankeyLayout, type SankeyData } from "../sankey-layout";

const noop = () => undefined;
const URL_PAINT = /^url\(#/;

const DATA: SankeyData = {
  links: [
    { source: "Search", target: "Home", value: 300 },
    { source: "Ads", target: "Home", value: 100 },
    { source: "Home", target: "Buy", value: 250 },
    { source: "Home", target: "Leave", value: 150 },
  ],
  nodes: [
    { category: "source", name: "Search" },
    { category: "source", name: "Ads" },
    { category: "page", name: "Home" },
    { color: "chart-5", name: "Buy" },
    { name: "Leave" },
  ],
};

function mockReducedMotion(reduce: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    addEventListener: noop,
    addListener: noop,
    dispatchEvent: () => false,
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    removeEventListener: noop,
    removeListener: noop,
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

interface ChartOptions extends Partial<SankeyChartProps> {
  link?: SankeyLinkProps;
  node?: SankeyNodeProps | null;
  tooltip?: SankeyTooltipProps | null;
}

function Chart({ link, node = {}, tooltip: tip = {}, ...props }: ChartOptions) {
  return (
    <SankeyChart aria-label="Traffic" data={DATA} {...props}>
      <SankeyLink {...link} />
      {node ? <SankeyNode {...node} /> : null}
      {tip ? <SankeyTooltip {...tip} /> : null}
    </SankeyChart>
  );
}

const nodeRects = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-mark="node"]'));
const linkPaths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-mark="link"]'));
const live = (container: HTMLElement) =>
  container.querySelector('[data-slot="chart-live-region"]')?.textContent ?? "";
const tooltip = (container: HTMLElement) =>
  container.querySelector('[data-slot="sankey-tooltip"]');
const group = () => screen.getByRole("group");
const press = (key: string, shiftKey = false) =>
  fireEvent.keyDown(group(), { key, shiftKey });

describe("nextSankeyItem", () => {
  const { nodes, links } = computeSankeyLayout(DATA, {
    height: 200,
    nodePadding: 10,
    nodeWidth: 10,
    width: 400,
  });
  const ordered = [...nodes].sort((a, b) => a.depth - b.depth || a.y0 - b.y0);
  const home = 2;

  it("ignores other keys and empty graphs", () => {
    expect(nextSankeyItem("a", false, null, nodes, links)).toBeUndefined();
    expect(nextSankeyItem("ArrowDown", false, null, [], [])).toBeUndefined();
  });

  it("clears on Escape and jumps with Home and End", () => {
    const current: SankeyActiveItem = { index: home, kind: "node" };
    expect(nextSankeyItem("Escape", false, current, nodes, links)).toBeNull();
    expect(nextSankeyItem("Home", false, current, nodes, links)).toEqual({
      index: ordered[0].index,
      kind: "node",
    });
    expect(nextSankeyItem("End", false, current, nodes, links)).toEqual({
      index: ordered.at(-1)?.index,
      kind: "node",
    });
  });

  it("starts at the first node, and recovers from a stale item", () => {
    const first = { index: ordered[0].index, kind: "node" };
    expect(nextSankeyItem("ArrowRight", false, null, nodes, links)).toEqual(
      first,
    );
    expect(
      nextSankeyItem(
        "ArrowDown",
        false,
        { index: 99, kind: "node" },
        nodes,
        links,
      ),
    ).toEqual(first);
    expect(
      nextSankeyItem(
        "ArrowDown",
        false,
        { index: 99, kind: "link" },
        nodes,
        links,
      ),
    ).toEqual(first);
  });

  it("moves within a column and clamps at its ends", () => {
    const column = ordered.filter((n) => n.depth === 0);
    const top = { index: column[0].index, kind: "node" } as const;
    expect(nextSankeyItem("ArrowDown", false, top, nodes, links)).toEqual({
      index: column[1].index,
      kind: "node",
    });
    expect(nextSankeyItem("ArrowUp", false, top, nodes, links)).toEqual(top);
  });

  it("changes column to the nearest node and stays at the edges", () => {
    const source = { index: 0, kind: "node" } as const;
    expect(nextSankeyItem("ArrowRight", false, source, nodes, links)).toEqual({
      index: home,
      kind: "node",
    });
    expect(nextSankeyItem("ArrowLeft", false, source, nodes, links)).toBe(
      source,
    );
  });

  it("enters the outgoing and incoming flows of a node with Shift", () => {
    const current = { index: home, kind: "node" } as const;
    const out = nextSankeyItem("ArrowRight", true, current, nodes, links);
    expect(out).toMatchObject({ direction: "out", from: home, kind: "link" });
    expect(nodes[home].outgoing).toContain((out as { index: number }).index);
    const inc = nextSankeyItem("ArrowLeft", true, current, nodes, links);
    expect(inc).toMatchObject({ direction: "in", from: home, kind: "link" });
    const sink = { index: 3, kind: "node" } as const;
    expect(nextSankeyItem("ArrowRight", true, sink, nodes, links)).toBe(sink);
  });

  it("walks sibling flows and leaves a flow to its ends", () => {
    const [a, b] = nodes[home].outgoing;
    const onA = {
      direction: "out",
      from: home,
      index: a,
      kind: "link",
    } as const;
    const step = nextSankeyItem("ArrowDown", false, onA, nodes, links);
    expect(step).toMatchObject({ direction: "out", from: home, kind: "link" });
    expect([a, b]).toContain((step as { index: number }).index);
    expect(nextSankeyItem("ArrowRight", false, onA, nodes, links)).toEqual({
      index: links[a].target,
      kind: "node",
    });
    expect(nextSankeyItem("ArrowLeft", false, onA, nodes, links)).toEqual({
      index: home,
      kind: "node",
    });
    const bare = nextSankeyItem(
      "ArrowUp",
      false,
      { index: a, kind: "link" },
      nodes,
      links,
    );
    expect(bare).toMatchObject({ direction: "out", from: home, kind: "link" });
    const incoming = nextSankeyItem(
      "ArrowDown",
      false,
      { direction: "in", index: nodes[home].incoming[0], kind: "link" },
      nodes,
      links,
    );
    expect(incoming).toMatchObject({ direction: "in", from: home });
  });
});

describe("SankeyChart", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(<Chart />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("draws one rect per node and one path per link", () => {
    const { container } = render(<Chart />);
    expect(nodeRects(container)).toHaveLength(5);
    expect(linkPaths(container)).toHaveLength(4);
    expect(nodeRects(container)[2]).toHaveAttribute("data-value", "400");
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("400")).toBeInTheDocument();
    expect(container.querySelector('[data-chart="sankey-chart"]')).toBeTruthy();
  });

  it("paints links with source-to-target gradients by default", () => {
    const { container } = render(<Chart />);
    expect(container.querySelectorAll("linearGradient")).toHaveLength(4);
    for (const path of linkPaths(container)) {
      expect(path.getAttribute("stroke")).toMatch(URL_PAINT);
    }
  });

  it("announces nodes and flows from the keyboard", () => {
    const { container } = render(<Chart />);
    expect(group()).toHaveAttribute("tabindex", "0");
    press("ArrowRight");
    press("ArrowRight");
    expect(live(container)).toBe(
      "Home: 400, 2 incoming flows, 2 outgoing flows",
    );
    expect(
      container.querySelector('[data-slot="sankey-active-node"]'),
    ).toBeTruthy();
    press("ArrowRight", true);
    expect(live(container)).toMatch(/^Home to (Buy|Leave): (250|150)$/);
    expect(
      container.querySelector('[data-slot="sankey-active-link"]'),
    ).toBeTruthy();
    press("ArrowRight");
    expect(live(container)).toMatch(/1 incoming flow, 0 outgoing flows$/);
    press("x");
    expect(live(container)).toMatch(/1 incoming flow/);
    press("Escape");
    expect(live(container)).toBe("");
  });

  it("fades the nodes outside the active node's flows", () => {
    const { container } = render(<Chart node={{ fadedOpacity: 0.2 }} />);
    press("Home");
    const groups = nodeRects(container).map((r) => r.parentElement);
    const faded = groups.filter((g) => g?.getAttribute("opacity") === "0.2");
    expect(faded.length).toBeGreaterThan(0);
    const fadedLinks = linkPaths(container).filter(
      (p) => p.getAttribute("stroke-opacity") === "0.1",
    );
    expect(fadedLinks).toHaveLength(3);
  });

  it("shows the node and flow tooltips on hover", async () => {
    restore = mockReducedMotion(true);
    const onActiveItemChange = vi.fn();
    const { container } = render(
      <Chart onActiveItemChange={onActiveItemChange} />,
    );
    fireEvent.pointerEnter(nodeRects(container)[3].parentElement as Element);
    expect(onActiveItemChange).toHaveBeenLastCalledWith({
      index: 3,
      kind: "node",
    });
    expect(tooltip(container)).toHaveTextContent("Buy");
    expect(tooltip(container)).toHaveTextContent("250");
    fireEvent.pointerEnter(linkPaths(container)[0]);
    expect(tooltip(container)).toHaveTextContent("Flow");
    expect(tooltip(container)).toHaveTextContent("→");
    const root = container.querySelector('[data-slot="sankey-links"]')
      ?.parentElement as Element;
    fireEvent.pointerLeave(root);
    expect(onActiveItemChange).toHaveBeenLastCalledWith(null);
    await waitFor(() => expect(tooltip(container)).toBeNull());
  });

  it("renders custom tooltip content and formatter", () => {
    const { container } = render(
      <Chart
        activeItem={{ index: 2, kind: "node" }}
        tooltip={{
          className: "custom-tip",
          formatValue: (v) => `${v} visits`,
          linkContent: ({ source, target }) => `${source.name}-${target.name}`,
          nodeContent: ({ node, incoming, outgoing, formatValue }) =>
            `${node.name} ${incoming.length}/${outgoing.length} ${formatValue(node.value)}`,
        }}
      />,
    );
    expect(tooltip(container)).toHaveTextContent("Home 2/2 400 visits");
    expect(tooltip(container)).toHaveClass("custom-tip");
  });

  it("renders a custom flow tooltip for a controlled link", () => {
    const { container } = render(
      <Chart
        activeItem={{ index: 0, kind: "link" }}
        tooltip={{
          exit: false,
          linkContent: ({ source, target, link, formatValue }) =>
            `${source.name}-${target.name} ${formatValue(link.value)}`,
        }}
      />,
    );
    expect(tooltip(container)?.textContent).toMatch(/-.* \d+/);
  });

  it("ignores pointer and keys when the parent controls the item", () => {
    const onActiveItemChange = vi.fn();
    const { container, rerender } = render(
      <Chart
        activeItem={{ index: 0, kind: "node" }}
        onActiveItemChange={onActiveItemChange}
      />,
    );
    expect(live(container)).toContain("Search");
    press("ArrowRight");
    expect(onActiveItemChange).toHaveBeenCalledWith({ index: 2, kind: "node" });
    expect(live(container)).toContain("Search");
    rerender(<Chart activeItem={null} />);
    expect(live(container)).toBe("");
    rerender(<Chart activeItem={{ index: 42, kind: "link" }} />);
    expect(live(container)).toBe("");
    rerender(<Chart activeItem={{ index: 42, kind: "node" }} />);
    expect(live(container)).toBe("");
  });

  it("clears the active item on blur", () => {
    const { container } = render(<Chart />);
    press("Home");
    expect(live(container)).not.toBe("");
    fireEvent.blur(group());
    expect(live(container)).toBe("");
  });

  it("supports link colour, stroke and pattern options", () => {
    const { container, rerender } = render(
      <Chart link={{ getLinkColor: () => "chart-3" }} />,
    );
    expect(linkPaths(container)[0]).toHaveAttribute(
      "stroke",
      "var(--color-chart-3)",
    );
    rerender(<Chart link={{ stroke: "chart-2" }} />);
    expect(linkPaths(container)[0]).toHaveAttribute(
      "stroke",
      "var(--color-chart-2)",
    );
    rerender(<Chart link={{ stroke: "url(#dither)" }} />);
    expect(linkPaths(container)[0]).toHaveAttribute("stroke", "url(#dither)");
    rerender(
      <Chart
        link={{
          getLinkPattern: (_, i) => (i === 0 ? "dots" : null),
          getNodeColor: () => "chart-4",
          useGradient: false,
        }}
      />,
    );
    expect(container.querySelectorAll("linearGradient")).toHaveLength(0);
    expect(linkPaths(container)[1]).toHaveAttribute(
      "stroke",
      "var(--color-chart-4)",
    );
    expect(
      container.querySelectorAll(
        'path[stroke^="url(#"][pointer-events="none"]',
      ),
    ).toHaveLength(1);
  });

  it("dims a link pattern when its flow is faded", () => {
    const { container } = render(
      <Chart
        activeItem={{ index: 0, kind: "node" }}
        link={{ getLinkPattern: () => "dots" }}
      />,
    );
    const faded = container.querySelectorAll(
      'path[pointer-events="none"][stroke-opacity="0.1"]',
    );
    expect(faded.length).toBeGreaterThan(0);
  });

  it("colours nodes by fill, getNodeColor, category and own colour", () => {
    const { container, rerender } = render(<Chart />);
    const fills = () => nodeRects(container).map((r) => r.getAttribute("fill"));
    const defaults = fills();
    expect(defaults[0]).toBe(defaults[1]);
    expect(defaults[3]).toBe("var(--color-chart-5)");
    rerender(<Chart node={{ fill: "chart-2" }} />);
    expect(new Set(fills().slice(0, 3))).toEqual(
      new Set(["var(--color-chart-2)"]),
    );
    rerender(<Chart node={{ fill: "url(#pattern)" }} />);
    expect(fills()[0]).toBe("url(#pattern)");
    rerender(<Chart node={{ getNodeColor: () => "chart-4" }} />);
    expect(fills()[0]).toBe("var(--color-chart-4)");
  });

  it("rotates labels and hides values on request", () => {
    const { container, rerender } = render(
      <Chart node={{ labelOrientation: "vertical" }} />,
    );
    expect(
      container.querySelectorAll('g[transform*="rotate(-90)"]'),
    ).toHaveLength(5);
    expect(screen.getByText("400")).toBeInTheDocument();
    rerender(
      <Chart node={{ labelOrientation: "vertical", showValueLabels: false }} />,
    );
    expect(screen.queryByText("400")).toBeNull();
    rerender(<Chart node={{ showValueLabels: false }} />);
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.queryByText("400")).toBeNull();
    rerender(<Chart node={{ showLabels: false }} />);
    expect(screen.queryByText("Home")).toBeNull();
  });

  it("draws without labels when SankeyNode is left out", () => {
    const { container } = render(<Chart node={null} tooltip={null} />);
    expect(nodeRects(container)).toHaveLength(0);
    expect(linkPaths(container)).toHaveLength(4);
  });

  it("draws static paths without the entrance", () => {
    const { container } = render(<Chart animate={false} />);
    expect(linkPaths(container)).toHaveLength(4);
    restore = mockReducedMotion(true);
    const reduced = render(<Chart animationDuration={0} />);
    expect(linkPaths(reduced.container)).toHaveLength(4);
  });

  it("respects margins, height and layout options", () => {
    const { container } = render(
      <Chart
        height={240}
        margin={{ bottom: 0, left: 0, right: 0, top: 0 }}
        nodeAlign="left"
        nodePadding={4}
        nodeWidth={8}
      />,
    );
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg).toHaveAttribute("height", "240");
    expect(nodeRects(container)[0]).toHaveAttribute("width", "8");
  });

  it("renders a static image when not interactive", () => {
    const { container } = render(<Chart interactive={false} />);
    expect(screen.getByRole("img")).not.toHaveAttribute("tabindex");
    fireEvent.pointerEnter(nodeRects(container)[0].parentElement as Element);
    expect(
      container.querySelector('[data-slot="sankey-active-node"]'),
    ).toBeNull();
  });

  it("takes no focus stop without nodes", () => {
    render(<Chart data={{ links: [], nodes: [] }} />);
    expect(group()).not.toHaveAttribute("tabindex");
  });

  it("renders the loading, empty and error states", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Chart status="loading" />);
    expect(screen.getByText("Loading chart")).toBeInTheDocument();
    rerender(<Chart status="empty" />);
    expect(screen.getByText("No data to show")).toBeInTheDocument();
    rerender(<Chart onRetry={onRetry} status="error" />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("formats values and replaces strings", () => {
    const { container } = render(
      <Chart
        formatValue={(v) => `${v} u`}
        messages={{
          sankeyKeyboardHint: "Flechas",
          sankeyNode: (name, value) => `${name} = ${value}`,
        }}
      />,
    );
    expect(screen.getByText("Flechas")).toBeInTheDocument();
    expect(screen.getByText("400 u")).toBeInTheDocument();
    press("Home");
    expect(live(container)).toMatch(/ = \d+ u$/);
  });

  it("throws when a part is used outside the chart", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(noop);
    expect(() => renderHook(() => useSankey())).toThrow(
      "useSankey must be used inside SankeyChart.",
    );
    spy.mockRestore();
  });
});
