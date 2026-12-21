export interface Point {
  x: number;
  y: number;
}

export const CORNER = { x: 190, y: 272 };
export const LABEL_X = 38;
export const SEAM_Y = 197;
const amplitude = (i: number) => {
  const grit = Math.sin(i * 83.17) * 5174.43;
  return (grit - Math.floor(grit) - 0.5) * 1.8;
};
const seam = Array.from({ length: 111 }, (_, i) => {
  const rel = i / 110;
  return {
    x: LABEL_X + rel * (CORNER.x - LABEL_X),
    y:
      SEAM_Y +
      Math.sin(rel * 18) * 0.8 +
      Math.max(0, 1 - Math.abs(rel - 0.26) * 13) * 4.8 +
      amplitude(i),
  };
});

export const STUB = [
  ...seam,
  { x: 190, y: 266 },
  { x: 189, y: 269 },
  { x: 186, y: 272 },
  { x: 43, y: 272 },
  { x: 39, y: 270 },
  { x: 38, y: 267 },
];
export const LABEL_HEAD = `M38 52 Q38 47 44 47 H184 Q190 47 190 53 L${seam
  .slice()
  .reverse()
  .map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)
  .join(" L")}Z`;

export function outline(points: Point[]) {
  return points.length
    ? `M${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`
    : "";
}

function clip(points: Point[], side: (p: Point) => number) {
  const result: Point[] = [];
  let previous = points.at(-1);
  if (!previous) {
    return result;
  }
  for (const point of points) {
    const a = side(previous);
    const b = side(point);
    if (a >= 0 !== b >= 0) {
      const t = a / (a - b);
      result.push({
        x: previous.x + (point.x - previous.x) * t,
        y: previous.y + (point.y - previous.y) * t,
      });
    }
    if (b >= 0) {
      result.push(point);
    }
    previous = point;
  }
  return result;
}

function area(points: Point[]) {
  return (
    Math.abs(
      points.reduce((sum, p, i) => {
        const q = points[(i + 1) % points.length];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) / 2
  );
}

export function peel(delta: Point) {
  const length = Math.hypot(delta.x, delta.y);
  if (length < 0.25) {
    return { flap: [], progress: 0, stuck: STUB };
  }
  const ux = delta.x / length;
  const uy = delta.y / length;
  // The crease bisects the stock corner and the point held by the pointer.
  const side = (p: Point) =>
    (p.x - CORNER.x) * ux + (p.y - CORNER.y) * uy - length * 0.5;
  const lifted = clip(STUB, (p) => -side(p));
  return {
    flap: lifted.map((p) => {
      const distance = side(p);
      return { x: p.x - 2 * ux * distance, y: p.y - 2 * uy * distance };
    }),
    progress: Math.min(1, area(lifted) / area(STUB)),
    stuck: clip(STUB, side),
  };
}

export function detachDistance(unit: Point) {
  return Math.max(
    ...STUB.map(
      (p) => 2 * ((p.x - CORNER.x) * unit.x + (p.y - CORNER.y) * unit.y),
    ),
  );
}
