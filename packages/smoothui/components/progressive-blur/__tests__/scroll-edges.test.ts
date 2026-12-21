import { expect, it } from "vitest";
import { NO_EDGES, readScrollEdges } from "../scroll-edges";

function viewport(metrics: Record<string, number>) {
  const node = document.createElement("div");
  for (const [field, value] of Object.entries(metrics)) {
    Object.defineProperty(node, field, { value });
  }
  return node;
}

it("only shows the edges that have remaining scroll, with a one-pixel tolerance", () => {
  const box = {
    clientHeight: 200,
    clientWidth: 240,
    scrollHeight: 490,
    scrollWidth: 240,
  };
  expect(readScrollEdges(viewport({ ...box, scrollTop: 0 }), false)).toEqual({
    ...NO_EDGES,
    bottom: 1,
  });
  expect(readScrollEdges(viewport({ ...box, scrollTop: 150 }), false)).toEqual({
    ...NO_EDGES,
    bottom: 1,
    top: 1,
  });
  expect(readScrollEdges(viewport({ ...box, scrollTop: 289 }), false)).toEqual({
    ...NO_EDGES,
    top: 1,
  });
  expect(
    readScrollEdges(viewport({ ...box, scrollHeight: 200 }), false),
  ).toEqual(NO_EDGES);
});

it("tracks physical horizontal edges, including negative scroll offsets in RTL", () => {
  const box = { clientWidth: 100, scrollWidth: 300 };
  expect(readScrollEdges(viewport({ ...box, scrollLeft: 0 }), false)).toEqual({
    ...NO_EDGES,
    right: 1,
  });
  expect(readScrollEdges(viewport({ ...box, scrollLeft: 0 }), true)).toEqual({
    ...NO_EDGES,
    left: 1,
  });
  expect(readScrollEdges(viewport({ ...box, scrollLeft: -200 }), true)).toEqual(
    { ...NO_EDGES, right: 1 },
  );
});
