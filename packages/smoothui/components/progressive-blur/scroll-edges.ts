export const EDGES = ["top", "bottom", "left", "right"] as const;

export type ScrollEdge = (typeof EDGES)[number];
export type EdgeStrengths = Record<ScrollEdge, number>;

export const NO_EDGES: EdgeStrengths = { bottom: 0, left: 0, right: 0, top: 0 };

const gain = (distance: number) =>
  Math.min(1, Math.max(0, (distance - 1) / 18));

export function readScrollEdges(
  node: HTMLElement,
  rtl: boolean,
): EdgeStrengths {
  const horizontal = Math.max(0, node.scrollWidth - node.clientWidth);
  const vertical = Math.max(0, node.scrollHeight - node.clientHeight);
  const top = Math.min(vertical, Math.max(0, node.scrollTop));
  const left = Math.min(
    horizontal,
    Math.max(0, rtl ? horizontal + node.scrollLeft : node.scrollLeft),
  );
  return {
    bottom: gain(vertical - top),
    left: gain(left),
    right: gain(horizontal - left),
    top: gain(top),
  };
}
