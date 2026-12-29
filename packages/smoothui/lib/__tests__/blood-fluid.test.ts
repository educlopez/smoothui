import { describe, expect, it } from "vitest";
import { createFluid, type Layers, type Edge } from "../blood-fluid";

const STEP = 1 / 60;
const run = (
  fluid: ReturnType<typeof createFluid>,
  seconds: number,
  edges: Edge[] = [],
  from = 1,
) => {
  const frames: Layers[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    frames.push(fluid.step(STEP, from + i * STEP, edges));
  }
  return frames;
};
const rows = (values: number[]) =>
  Array.from({ length: values.length / 8 }, (_, i) =>
    values.slice(i * 8, i * 8 + 8),
  );
const create = () => {
  const fluid = createFluid();
  fluid.resize(600, 600);
  return fluid;
};

describe("blood fluid", () => {
  it("dries in place so the frame loop can stop", () => {
    const fluid = create();
    fluid.splat(300, 200, 1, 1);
    const frames = run(fluid, 45);
    expect(fluid.idle).toBe(true);
    const dried = frames.flatMap(({ body }) => body);
    expect(dried.length).toBeGreaterThan(0);
    expect(dried.every(Number.isFinite)).toBe(true);
  });

  it("lets a heavy pool run while a single drop holds on", () => {
    const drop = create();
    drop.open({ rate: 60, seconds: 0.03, spread: 0, x: 300, y: 100 });
    const pool = create();
    pool.open({ rate: 260, seconds: 1.5, spread: 30, x: 300, y: 100 });
    const lowest = (fluid: ReturnType<typeof createFluid>) =>
      Math.max(...rows(run(fluid, 4).at(-1)?.live ?? []).map(([, , , y]) => y));
    expect(lowest(drop)).toBeLessThan(110);
    expect(lowest(pool)).toBeGreaterThan(220);
  });

  it("beads up on the edge of an element, then spills over its face", () => {
    const card = { bottom: 420, left: 100, right: 500, top: 200 };
    const pour = (edges: Edge[]) => {
      const fluid = create();
      fluid.open({ rate: 90, seconds: 2, spread: 8, x: 300, y: 60 });
      return run(fluid, 6, edges).map(({ live }) => rows(live));
    };
    // Drops times frames spent on the edge: the step has to hold them up.
    const dwell = (frames: number[][][]) =>
      frames.flat().filter(([, , , y]) => y > 186 && y < 206).length;
    const smooth = pour([]);
    const stepped = pour([card]);
    expect(dwell(stepped)).toBeGreaterThan(dwell(smooth) * 1.3);
    // It goes over the card, and nothing shoots off sideways.
    const drops = stepped.flat();
    expect(drops.some(([, , , y]) => y > 260)).toBe(true);
    expect(drops.every(([, , x]) => x > 200 && x < 400)).toBe(true);
  });

  it("keeps every drop when the canvas grows around it", () => {
    const fluid = create();
    fluid.open({ rate: 60, seconds: 2, spread: 4, x: 200, y: 60 });
    const before = rows(run(fluid, 1).at(-1)?.live ?? []);
    fluid.shift(40, 0);
    fluid.resize(680, 600);
    const after = rows(fluid.step(STEP, 2, []).live);
    expect(after.length).toBeGreaterThanOrEqual(before.length);
    const middle = (drops: number[][]) =>
      drops.reduce((all, drop) => all + drop[2], 0) / drops.length;
    expect(middle(after) - middle(before)).toBeCloseTo(40, -1);
  });

  it("loads the pointer with blood and runs out as it spreads", () => {
    const fluid = create();
    fluid.spread(100, 100, 200, 100, 1);
    expect(fluid.step(STEP, 1, []).brush).toHaveLength(0);

    fluid.splat(150, 300, 1, 1);
    run(fluid, 0.5);
    for (let x = 120; x < 560; x += 10) {
      fluid.spread(x, 300, x + 10, 300, 1.5);
    }
    const strokes = rows(fluid.step(STEP, 1.5, []).brush);
    const loads = strokes.map((stroke) => stroke[6]);
    expect(Math.max(...loads)).toBeGreaterThan(0.4);
    expect(loads.at(-1)).toBeLessThan(0.2);
  });

  it("keeps falling from the same place when the area is resized", () => {
    const fluid = create();
    fluid.open({ rate: 60, seconds: 1, spread: 3, x: 300, y: 100 });
    run(fluid, 1);
    const before = rows(fluid.step(STEP, 2, []).live);
    fluid.shift(-100, 20);
    fluid.resize(400, 640);
    const after = rows(fluid.step(STEP, 2 + STEP, []).live);
    expect(after.length).toBe(before.length);
    const middle = (values: number[][], at: number) =>
      values.reduce((sum, row) => sum + row[at], 0) / values.length;
    expect(middle(after, 2) - middle(before, 2)).toBeCloseTo(-100, -1);
    expect(middle(after, 3) - middle(before, 3)).toBeCloseTo(20, -1);
  });

  it("pours only from the stretch of edge it is given", () => {
    const fluid = create();
    fluid.pour(400, 600, 1, 1);
    const drops = run(fluid, 1).flatMap(({ live }) => rows(live));
    expect(drops.length).toBeGreaterThan(0);
    expect(Math.min(...drops.map(([x]) => x))).toBeGreaterThan(300);
  });

  it("moves wet wall along however small the resize steps are", () => {
    // Strokes drawn at `x` after blood ran down x = 300 and dried there.
    const strokes = (x: number, before: number, steps: number[], y = 110) => {
      const fluid = create();
      const slide = (by: number) => {
        fluid.shift(by, 0);
        fluid.resize(600, 600);
      };
      slide(before);
      fluid.open({ rate: 60, seconds: 1, spread: 2, x: 300, y: 100 });
      run(fluid, 2);
      fluid.stop();
      for (const step of steps) {
        slide(step);
      }
      for (let i = 0; i < 8; i++) {
        fluid.spread(x, y, x + 1, y, 3);
      }
      return fluid.step(STEP, 3, []).brush.length;
    };
    const small = Array.from({ length: 45 }, () => 1);
    expect(strokes(300, 0, [])).toBeGreaterThan(0);
    expect(strokes(345, 0, [45])).toBeGreaterThan(0);
    expect(strokes(345, 0, small)).toBeGreaterThan(0);
    expect(strokes(300, 0, small)).toBe(0);
    // Movement from before there was any blood does not count.
    expect(strokes(288, 0, [1], 77)).toBeGreaterThan(0);
    expect(strokes(288, 7, [1], 77)).toBeGreaterThan(0);
  });
});
