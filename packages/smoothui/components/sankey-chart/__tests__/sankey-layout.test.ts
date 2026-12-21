import { describe, expect, it } from "vitest";
import { computeSankeyLayout, type SankeyData } from "../sankey-layout";

const BOX = { height: 200, nodePadding: 10, nodeWidth: 10, width: 400 };
const PATH_START = /^M/;

const DATA: SankeyData = {
  links: [
    { source: "Search", target: "Home", value: 30 },
    { source: "Ads", target: "Home", value: 10 },
    { source: "Home", target: "Buy", value: 25 },
    { source: "Home", target: "Leave", value: 15 },
  ],
  nodes: [
    { name: "Search" },
    { name: "Ads" },
    { name: "Home" },
    { name: "Buy" },
    { name: "Leave" },
  ],
};

describe("computeSankeyLayout", () => {
  it("returns an empty layout without nodes", () => {
    expect(computeSankeyLayout({ links: [], nodes: [] }, BOX)).toEqual({
      depth: 0,
      links: [],
      nodes: [],
    });
  });

  it("puts a short-path sink in the column it is drawn in", () => {
    // Search -> Leave is one step, but justify draws Leave in the last column.
    const layout = computeSankeyLayout(
      {
        links: [
          { source: "Search", target: "Home", value: 30 },
          { source: "Home", target: "Buy", value: 20 },
          { source: "Search", target: "Leave", value: 10 },
        ],
        nodes: [
          { name: "Search" },
          { name: "Home" },
          { name: "Buy" },
          { name: "Leave" },
        ],
      },
      BOX,
    );
    const [, , buy, leave] = layout.nodes;
    expect(leave.x0).toBe(buy.x0);
    expect(leave.depth).toBe(buy.depth);
    expect(layout.depth).toBe(3);
  });

  it("lays out nodes in columns with in and out flows", () => {
    const layout = computeSankeyLayout(DATA, BOX);
    expect(layout.depth).toBe(3);
    expect(layout.nodes.map((n) => n.name)).toEqual([
      "Search",
      "Ads",
      "Home",
      "Buy",
      "Leave",
    ]);
    expect(layout.nodes.map((n) => n.depth)).toEqual([0, 0, 1, 2, 2]);
    const [, , home] = layout.nodes;
    expect(home.value).toBe(40);
    expect(home.incoming).toHaveLength(2);
    expect(home.outgoing).toHaveLength(2);
    expect(home.datum).toBe(DATA.nodes[2]);
    for (const node of layout.nodes) {
      expect(node.x0).toBeGreaterThanOrEqual(0);
      expect(node.x1).toBeLessThanOrEqual(400);
      expect(node.y1).toBeGreaterThan(node.y0);
    }
  });

  it("keeps each link's datum, endpoints and path", () => {
    const layout = computeSankeyLayout(DATA, BOX);
    expect(layout.links).toHaveLength(4);
    for (const link of layout.links) {
      expect(link.path).toMatch(PATH_START);
      expect(link.width).toBeGreaterThanOrEqual(1);
      expect(link.x1).toBeGreaterThan(link.x0);
      expect(DATA.links).toContain(link.datum);
      expect(link.value).toBe(link.datum.value);
    }
    const first = layout.links.find((l) => l.datum === DATA.links[0]);
    expect(first?.source).toBe(0);
    expect(first?.target).toBe(2);
  });

  it("resolves links by index as well as by name", () => {
    const layout = computeSankeyLayout(
      {
        links: [
          { source: 0, target: 1, value: 5 },
          { source: "B", target: 2, value: 5 },
        ],
        nodes: [{ name: "A" }, { name: "B" }, { name: "C" }],
      },
      BOX,
    );
    expect(layout.links.map((l) => [l.source, l.target])).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it("drops links to unknown nodes, out of range indices and non-positive values", () => {
    const layout = computeSankeyLayout(
      {
        links: [
          { source: "A", target: "Nowhere", value: 5 },
          { source: 0, target: 9, value: 5 },
          { source: -1, target: 1, value: 5 },
          { source: 0, target: 1, value: 0 },
          { source: 0, target: 1, value: -3 },
          { source: 0, target: 1, value: Number.NaN },
          { source: 0, target: 1, value: 4 },
        ],
        nodes: [{ name: "A" }, { name: "B" }],
      },
      BOX,
    );
    expect(layout.links).toHaveLength(1);
    expect(layout.links[0].datum.value).toBe(4);
  });

  it("lays out isolated nodes with no links", () => {
    const layout = computeSankeyLayout(
      { links: [], nodes: [{ name: "Solo" }] },
      BOX,
    );
    expect(layout.depth).toBe(1);
    expect(layout.nodes[0].incoming).toEqual([]);
    expect(layout.nodes[0].value).toBe(0);
  });

  it("aligns sinks by the chosen strategy", () => {
    const data: SankeyData = {
      links: [
        { source: "A", target: "B", value: 1 },
        { source: "B", target: "C", value: 1 },
        { source: "A", target: "D", value: 1 },
      ],
      nodes: [{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }],
    };
    const place = (nodeAlign: "justify" | "left" | "right" | "center") => {
      const { nodes } = computeSankeyLayout(data, { ...BOX, nodeAlign });
      return { b: nodes[1].x0, c: nodes[2].x0, d: nodes[3].x0 };
    };
    expect(place("left").d).toBe(place("left").b);
    expect(place("justify").d).toBe(place("justify").c);
    expect(place("right").d).toBe(place("right").c);
    expect(place("center").d).toBe(place("center").b);
  });

  it("keeps a usable extent for a zero-sized box", () => {
    const layout = computeSankeyLayout(DATA, {
      ...BOX,
      height: 0,
      nodePadding: 0,
      width: 0,
    });
    expect(layout.nodes).toHaveLength(5);
    for (const node of layout.nodes) {
      expect(Number.isFinite(node.x0)).toBe(true);
      expect(Number.isFinite(node.y1)).toBe(true);
    }
  });
});
