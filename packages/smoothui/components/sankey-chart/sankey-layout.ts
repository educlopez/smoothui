import type { ChartColor } from "@repo/smoothui/components/chart";
import {
  type SankeyLink as D3SankeyLink,
  type SankeyNode as D3SankeyNode,
  sankey as d3Sankey,
  sankeyCenter,
  sankeyJustify,
  sankeyLeft,
  sankeyLinkHorizontal,
  sankeyRight,
} from "d3-sankey";

/** A node of the input data. */
export interface SankeyNodeDatum {
  /** Role group of the node (source, landing, outcome...). Nodes of one category share a colour. */
  category?: string;
  /** Role of this node; wins over the category colour. */
  color?: ChartColor;
  name: string;
  [key: string]: unknown;
}

/** A link of the input data: `source` and `target` are node indices or node names. */
export interface SankeyLinkDatum {
  source: number | string;
  target: number | string;
  value: number;
  [key: string]: unknown;
}

export interface SankeyData {
  links: SankeyLinkDatum[];
  nodes: SankeyNodeDatum[];
}

export type SankeyNodeAlign = "justify" | "left" | "right" | "center";

/** A node after layout, in plot pixels. */
export interface SankeyLayoutNode {
  datum: SankeyNodeDatum;
  /** Column, from 0. */
  depth: number;
  incoming: number[];
  index: number;
  name: string;
  outgoing: number[];
  /** The larger of the sum of incoming and the sum of outgoing link values. */
  value: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** A link after layout. */
export interface SankeyLayoutLink {
  datum: SankeyLinkDatum;
  index: number;
  /** SVG path of the link's centre line; stroke it with `width`. */
  path: string;
  source: number;
  target: number;
  value: number;
  /** Stroke width of the link path. */
  width: number;
  /** Start (right edge of the source) and end (left edge of the target) along x. */
  x0: number;
  x1: number;
  /** Centre of the link at its source and at its target along y. */
  y0: number;
  y1: number;
}

export interface SankeyLayout {
  /** Number of columns. */
  depth: number;
  links: SankeyLayoutLink[];
  nodes: SankeyLayoutNode[];
}

const ALIGN = {
  center: sankeyCenter,
  justify: sankeyJustify,
  left: sankeyLeft,
  right: sankeyRight,
} as const;

interface N {
  i: number;
}
interface L {
  i: number;
}

/** Lays out nodes and links with d3-sankey inside a `width` by `height` box. The graph must be acyclic. */
export function computeSankeyLayout(
  data: SankeyData,
  options: {
    width: number;
    height: number;
    nodeWidth: number;
    nodePadding: number;
    nodeAlign?: SankeyNodeAlign;
  },
): SankeyLayout {
  const byName = new Map(data.nodes.map((n, i) => [n.name, i]));
  const resolve = (ref: number | string) =>
    typeof ref === "number" ? ref : (byName.get(ref) ?? -1);
  const valid = data.links
    .map((link, i) => ({
      i,
      link,
      source: resolve(link.source),
      target: resolve(link.target),
    }))
    .filter(
      (l) =>
        l.source >= 0 &&
        l.target >= 0 &&
        l.source < data.nodes.length &&
        l.target < data.nodes.length &&
        Number.isFinite(l.link.value) &&
        l.link.value > 0,
    );
  if (!data.nodes.length) {
    return { depth: 0, links: [], nodes: [] };
  }
  const generator = d3Sankey<N, L>()
    .nodeWidth(options.nodeWidth)
    .nodePadding(options.nodePadding)
    .nodeAlign(ALIGN[options.nodeAlign ?? "justify"])
    .extent([
      [0, 0],
      [Math.max(1, options.width), Math.max(1, options.height)],
    ]);
  const graph = generator({
    links: valid.map((l) => ({
      i: l.i,
      source: l.source,
      target: l.target,
      value: l.link.value,
    })),
    nodes: data.nodes.map((_, i) => ({ i })),
  });
  const linkPath = sankeyLinkHorizontal<N, L>();
  const links: SankeyLayoutLink[] = graph.links.map((link, index) => {
    const source = (link.source as D3SankeyNode<N, L>).i;
    const target = (link.target as D3SankeyNode<N, L>).i;
    return {
      datum: data.links[link.i],
      index,
      path: linkPath(link as D3SankeyLink<N, L>) ?? "",
      source,
      target,
      value: link.value,
      width: Math.max(1, link.width ?? 1),
      x0: (link.source as D3SankeyNode<N, L>).x1 ?? 0,
      x1: (link.target as D3SankeyNode<N, L>).x0 ?? 0,
      y0: link.y0 ?? 0,
      y1: link.y1 ?? 0,
    };
  });
  const nodes: SankeyLayoutNode[] = graph.nodes.map((node) => ({
    datum: data.nodes[node.i],
    // The drawn column is d3's `layer` (aligned), not `depth` (steps from a
    // source): with `justify` a short-path sink sits in the last column, so
    // keyboard columns and per-column colour must follow `layer`.
    depth: (node as { layer?: number }).layer ?? node.depth ?? 0,
    incoming: links.filter((l) => l.target === node.i).map((l) => l.index),
    index: node.i,
    name: data.nodes[node.i].name,
    outgoing: links.filter((l) => l.source === node.i).map((l) => l.index),
    value: node.value ?? 0,
    x0: node.x0 ?? 0,
    x1: node.x1 ?? 0,
    y0: node.y0 ?? 0,
    y1: node.y1 ?? 0,
  }));
  nodes.sort((a, b) => a.index - b.index);
  return { depth: Math.max(0, ...nodes.map((n) => n.depth)) + 1, links, nodes };
}
