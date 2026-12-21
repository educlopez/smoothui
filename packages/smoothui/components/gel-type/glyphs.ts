const GLYPHS: Record<string, string> = {
  A: "M5 89 32 12Q34 7 37 15L65 89M16 65 54 55",
  B: "M9 89V13H34C70 13 67 47 34 47H10M34 47C76 47 74 89 35 89H9",
  C: "M63 26C43-4 9 14 8 49C6 83 40 104 64 77",
  D: "M10 89V13H29C79 13 79 89 29 89H10",
  E: "M61 13H11V89H62M11 49H50",
  F: "M62 13H11V89M11 49H50",
  G: "M62 23C42-1 9 13 8 48C6 85 43 103 62 77Q68 68 67 54H43",
  H: "M10 13V89M61 13V89M10 49H61",
  I: "M13 13H57M35 13V89M13 89H57",
  J: "M20 13H59V65C59 99 16 101 10 70",
  K: "M10 13V89M62 13 10 60M32 44 64 89",
  L: "M12 13V71Q12 89 29 89H61",
  M: "M6 89 12 13 35 53 59 13 65 89",
  N: "M10 89V13L61 89V13",
  O: "M35 12C-1 12-1 90 35 90S71 12 35 12Z",
  P: "M10 89V13H34C75 13 75 54 34 54H10",
  Q: "M35 12C-1 12-1 90 35 90S71 12 35 12ZM44 70 65 93",
  R: "M10 89V13H34C75 13 75 53 34 53H10M35 53 63 89",
  S: "M61 26C50 1 11 7 10 31C8 58 65 46 63 72C62 96 24 99 10 76",
  T: "M6 13H65M35 13V89",
  U: "M9 13V58C9 102 63 102 63 58V13",
  V: "M6 13 30 84Q35 96 40 84L65 13",
  W: "M4 13 16 89 35 53 54 89 67 13",
  X: "M8 13 63 89M63 13 8 89",
  Y: "M6 13 35 53 65 13M35 53V89",
  Z: "M9 13H63L8 89H63",
};

const STAGGER = [-10, 9, -3, 5];
const TILT = [-10, 5, 11, -5];
export const RADIUS = 10.8;
export const HEIGHT = 172;
export const SEGMENTS = 58;
const UNSUPPORTED = /[^A-Z ]/g;
const DIACRITICS = /\p{Diacritic}/gu;
const SPACES = / +/g;

export function makeWord(text: string) {
  const clean = text
    .toUpperCase()
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(UNSUPPORTED, "")
    .trim()
    .replace(SPACES, " ")
    .slice(0, 8)
    .trim();
  const occurrences: Record<string, number> = {};
  const glyphs: { key: string; path: string; transform: string; x: number }[] =
    [];
  let x = 26;
  for (const letter of clean) {
    if (letter === " ") {
      x += 35;
      continue;
    }
    const index = glyphs.length;
    occurrences[letter] = (occurrences[letter] ?? 0) + 1;
    glyphs.push({
      key: letter + occurrences[letter],
      path: GLYPHS[letter],
      transform: `translate(${x} ${33 + STAGGER[index % 4]}) rotate(${TILT[index % 4]} 35 50)`,
      x,
    });
    x += 64;
  }
  return { glyphs, label: clean, width: x + 34 };
}

export function samplePath(path: SVGPathElement) {
  const transforms = path.transform.baseVal;
  let matrix = new DOMMatrix();
  for (let i = 0; i < transforms.numberOfItems; i++) {
    matrix = matrix.multiply(transforms.getItem(i).matrix);
  }
  const length = path.getTotalLength();
  const segments = new Float32Array(SEGMENTS * 4);
  let previous = path.getPointAtLength(0);
  let count = 0;
  for (let i = 1; i <= SEGMENTS; i++) {
    const next = path.getPointAtLength((i * length) / SEGMENTS);
    if (
      Math.hypot(next.x - previous.x, next.y - previous.y) <
      (length / SEGMENTS) * 1.15
    ) {
      const a = matrix.transformPoint({ x: previous.x, y: previous.y });
      const b = matrix.transformPoint({ x: next.x, y: next.y });
      segments.set([a.x, a.y, b.x, b.y], count * 4);
      count++;
    }
    previous = next;
  }
  return { count, segments };
}

export interface Point {
  x: number;
  y: number;
}

export function segmentDistance(
  x: number,
  y: number,
  segments: Float32Array,
  count: number,
) {
  let nearest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < count * 4; i += 4) {
    const ax = segments[i];
    const ay = segments[i + 1];
    const dx = segments[i + 2] - ax;
    const dy = segments[i + 3] - ay;
    const t = Math.max(
      0,
      Math.min(
        1,
        ((x - ax) * dx + (y - ay) * dy) / Math.max(0.001, dx * dx + dy * dy),
      ),
    );
    nearest = Math.min(nearest, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return nearest;
}
