const GRID = 96;

// These values are encoded displacement vectors, not presentation colors.
export function refractionVector(x: number, y: number) {
  const radius = (x * x + y * y) / 2;
  // A monotonic curve magnifies the centre without folding strokes at the bevel.
  return {
    x: -x * (0.36 + radius * 0.16),
    y: -y * (0.33 + radius * 0.19),
  };
}

export interface LensStop {
  key: string;
  width: number;
  x: number;
  y: number;
}

export function trackLens(
  rows: readonly LensStop[],
  pointer: number,
  snap = false,
): LensStop | undefined {
  const [first] = rows;
  const last = rows.at(-1);
  if (!(first && last)) {
    return;
  }
  if (pointer <= first.y) {
    return first;
  }
  if (pointer >= last.y) {
    return last;
  }
  const index = rows.findIndex((row) => row.y >= pointer);
  const a = rows[index - 1],
    b = rows[index];
  if (!(a && b)) {
    return first;
  }
  const t = (pointer - a.y) / Math.max(1, b.y - a.y);
  const nearest = t < 0.5 ? a : b;
  if (snap) {
    return nearest;
  }
  const shape = t * t * (3 - 2 * t);
  return {
    key: nearest.key,
    width: a.width + (b.width - a.width) * shape,
    x: a.x + (b.x - a.x) * shape,
    y: pointer,
  };
}

let map: string | undefined;

export function makeRefractionMap() {
  if (map) {
    return map;
  }
  const canvas = document.createElement("canvas");
  canvas.width = GRID;
  canvas.height = GRID;
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  const frame = context.createImageData(GRID, GRID);
  const channel = (offset: number) => 128 + offset * 110;
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const px = (j * GRID + i) * 4;
      const vector = refractionVector(
        (2 * i) / (GRID - 1) - 1,
        (2 * j) / (GRID - 1) - 1,
      );
      frame.data[px] = channel(vector.x);
      frame.data[px + 1] = channel(vector.y);
      frame.data[px + 2] = 128;
      frame.data[px + 3] = 255;
    }
  }
  context.putImageData(frame, 0, 0);
  map = canvas.toDataURL();
  return map;
}
