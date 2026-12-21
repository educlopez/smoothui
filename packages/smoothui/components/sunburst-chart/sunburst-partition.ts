import type {
  ChartColor,
  ChartPatternPreset,
} from "@repo/smoothui/components/chart";
import {
  type HierarchyRectangularNode,
  hierarchy,
  partition,
} from "d3-hierarchy";

/** One node of a sunburst tree. */
export interface SunburstNode {
  children?: SunburstNode[];
  /** Role of the node and, unless they set their own, its descendants. Defaults to the palette position of its branch. */
  color?: ChartColor;
  name: string;
  /** Pattern drawn over the segment in its colour. */
  pattern?: ChartPatternPreset;
  /** Value of a leaf. A parent's value is the sum of its children. */
  value?: number;
}

/** A node as the layout sees it; the root is a focus but never an arc. */
export interface SunburstFocus {
  depth: number;
  hasChildren: boolean;
  id: string;
  name: string;
  parentId: string | null;
  value: number;
  /** Start and end of the node around the full circle, as fractions from 0 to 1. */
  x0: number;
  x1: number;
}

/** One drawn segment. */
export interface SunburstArc extends SunburstFocus {
  /** Ids from the root down to the parent. */
  ancestorIds: string[];
  /** Position in the `arcs` array; what `SunburstSegment index` and `hoveredIndex` refer to. */
  arcIndex: number;
  /** Index of its top-level ancestor among the root's children (itself at depth 1). */
  branchIndex: number;
  /** Role inherited from the closest node that sets one. */
  color?: ChartColor;
  node: SunburstNode;
  pattern?: ChartPatternPreset;
}

export interface SunburstLayout {
  arcs: SunburstArc[];
  /** Every node, the root included, by id. */
  focusById: Record<string, SunburstFocus>;
  /** Deepest level below the root. */
  maxDepth: number;
  rootId: string;
}

function leafValue(node: SunburstNode): number {
  if (node.children && node.children.length > 0) {
    return 0;
  }
  const v = Number(node.value);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

/**
 * Lays a tree out as a partition of the circle, in data order. Ids are the path of names from the root, joined with
 * "/" (a repeated name among siblings gets "~2", "~3").
 */
export function buildArcs(data: SunburstNode): SunburstLayout {
  const rootNode: SunburstNode =
    data && typeof data === "object" ? data : { children: [], name: "" };
  const root = partition<SunburstNode>().size([1, 1])(
    hierarchy(rootNode, (d) => d.children).sum(leafValue),
  ) as HierarchyRectangularNode<SunburstNode>;
  const ids = new Map<HierarchyRectangularNode<SunburstNode>, string>();
  const rootId = rootNode.name || "root";
  ids.set(root, rootId);
  const focusById: Record<string, SunburstFocus> = {};
  const arcs: SunburstArc[] = [];
  let maxDepth = 0;
  root.each((node) => {
    if (node.parent) {
      const parentId = ids.get(node.parent) ?? rootId;
      const siblings = node.parent.children ?? [];
      const position = siblings.indexOf(node);
      const repeats = siblings
        .slice(0, position)
        .filter((s) => s.data.name === node.data.name).length;
      ids.set(
        node,
        `${parentId}/${node.data.name}${repeats ? `~${repeats + 1}` : ""}`,
      );
    }
    const id = ids.get(node) ?? rootId;
    const parentId = node.parent ? (ids.get(node.parent) ?? null) : null;
    const entry: SunburstFocus = {
      depth: node.depth,
      hasChildren: Boolean(node.children?.length),
      id,
      name: node.data.name,
      parentId,
      value: node.value ?? 0,
      x0: node.x0,
      x1: node.x1,
    };
    focusById[id] = entry;
    maxDepth = Math.max(maxDepth, node.depth);
    if (!node.parent) {
      return;
    }
    const lineage = node.ancestors().reverse();
    const branch = lineage[1] ?? node;
    const inherited = [...lineage]
      .reverse()
      .find((n) => n.depth > 0 && n.data.color)?.data.color;
    arcs.push({
      ...entry,
      ancestorIds: lineage.slice(0, -1).map((n) => ids.get(n) ?? rootId),
      arcIndex: arcs.length,
      branchIndex: Math.max(0, (root.children ?? []).indexOf(branch)),
      color: inherited,
      node: node.data,
      pattern: node.data.pattern,
    });
  });
  return { arcs, focusById, maxDepth, rootId };
}
