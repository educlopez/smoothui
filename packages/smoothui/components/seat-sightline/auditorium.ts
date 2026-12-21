export interface Pair {
  column: number;
  row: number;
}
type Point = readonly [number, number, number];
type Pixel = readonly [number, number];

export const rowLabel = (index: number) => String.fromCharCode(65 + index);
export const seatX = (column: number) =>
  (column - 5.5) * 0.8 + (column < 6 ? -0.5 : 0.5);

export const seatZ = (row: number) => 3.65 + row * 1.43;
export const floorY = (row: number) => row * 0.19;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const half = 6.05;
const end = 15.1;
const near = 0.28;
const curve = (x: number) => x * x * (3 - 2 * x);
const progress = (value: number, from: number, to: number) =>
  curve(Math.max(0, Math.min(1, (value - from) / (to - from))));
const shade = (color: string, light: number) =>
  `color-mix(in srgb, ${color} ${light}%, black)`;

export interface SceneColors {
  amber: string;
  green: string;
  ink: string;
  pink: string;
}

export function cameraPose(
  w: number,
  h: number,
  t: number,
  look: number,
  pair: Pair,
) {
  const dive = progress(t, 0.12, 0.92);
  const approach = progress(t, 0.06, 0.87);
  const origin: Point = [
    lerp(0, (seatX(pair.column) + seatX(pair.column + 1)) * 0.5, approach),
    lerp(20.3, floorY(pair.row) + 1.65, dive),
    lerp(9.1, seatZ(pair.row) - 0.28, approach),
  ];
  return {
    horizon: lerp(0.45, 0.44, dive),
    lens: Math.min(w * 1.02, Math.max(w * 0.6, h * 0.74)),
    origin,
    pitch: lerp(1.38, -0.05, dive),
    yaw: look * 0.56 * dive,
  };
}

export function createArtwork(title: string, colors: SceneColors) {
  const image = document.createElement("canvas");
  image.width = 800;
  image.height = 360;
  const c = image.getContext("2d");
  if (!c) {
    return image;
  }
  const ground = c.createLinearGradient(0, 0, 800, 360);
  ground.addColorStop(0, shade(colors.green, 17));
  ground.addColorStop(0.54, shade(colors.green, 4));
  ground.addColorStop(1, shade(colors.pink, 14));
  c.fillStyle = ground;
  c.fillRect(0, 0, 800, 360);

  for (const [x, y, radius, pigment] of [
    [158, 54, 245, colors.green],
    [638, 318, 202, colors.green],
    [710, 32, 132, colors.pink],
  ] as const) {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, pigment);
    light.addColorStop(1, "transparent");
    c.globalAlpha = 0.39;
    c.fillStyle = light;
    c.fillRect(0, 0, 800, 360);
  }
  for (let i = 0; i < 13; i++) {
    const radius = 72 + i * 19;
    c.beginPath();
    c.ellipse(399, 177, radius * 2.45, radius, -0.48, 0, Math.PI * 2);
    c.strokeStyle = i % 4 === 0 ? colors.ink : colors.green;
    c.globalAlpha = 0.13 + i * 0.012;
    c.lineWidth = i % 4 === 0 ? 1.8 : 0.9;
    c.stroke();
  }
  for (let i = 0; i < 1280; i++) {
    const x = (Math.sin(i * 12.9898) * 10_000) % 1;
    const y = (Math.sin(i * 78.233) * 10_000) % 1;
    c.globalAlpha = 0.17 * Math.abs(x);
    c.fillStyle = colors.ink;
    c.fillRect(
      Math.abs(x) * 800,
      Math.abs(y) * 360,
      1 + (i % 7 === 0 ? 1 : 0),
      1,
    );
  }
  const titleField = c.createRadialGradient(400, 180, 38, 400, 180, 280);
  titleField.addColorStop(0, shade(colors.green, 7));
  titleField.addColorStop(1, "transparent");
  c.globalAlpha = 0.94;
  c.fillStyle = titleField;
  c.fillRect(0, 0, 800, 360);
  c.fillStyle = colors.ink;
  c.globalAlpha = 1;
  c.textAlign = "center";
  c.font = "600 62px system-ui, sans-serif";
  c.fillText(title, 400, 196, 690);
  return image;
}

export function paintAuditorium(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  look: number,
  pair: Pair,
  colors: SceneColors,
  artwork: HTMLCanvasElement,
) {
  c.clearRect(0, 0, w, h);
  if (t <= 0) {
    return;
  }
  const { horizon, lens, origin, pitch, yaw } = cameraPose(w, h, t, look, pair);
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const eye = (p: Point): Point => {
    const [x, y, z] = p.map((coord, i) => coord - origin[i]);
    return [
      x * cy + z * sy,
      x * sy * sp + y * cp - z * cy * sp,
      x * sy * cp - y * sp - z * cy * cp,
    ];
  };
  const screen = ([x, y, z]: Point): Pixel => [
    w / 2 + (x * lens) / z,
    h * horizon - (y * lens) / z,
  ];
  const shape = (world: Point[], fill: string | CanvasGradient) => {
    const camera = world.map(eye);
    const clipped: Point[] = [];
    for (let i = 0; i < camera.length; i++) {
      const a = camera[i];
      const b = camera[(i + 1) % camera.length];
      if (a[2] >= near) {
        clipped.push(a);
      }
      if (a[2] < near !== b[2] < near) {
        const part = (near - a[2]) / (b[2] - a[2]);
        clipped.push([lerp(a[0], b[0], part), lerp(a[1], b[1], part), near]);
      }
    }
    if (clipped.length < 3) {
      return;
    }
    c.beginPath();
    for (const p of clipped) {
      c.lineTo(...screen(p));
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  const ink = (n: number) => shade(colors.ink, n);
  const warm = (n: number) => shade(colors.amber, n);
  const glow = c.createLinearGradient(0, 0, w, 0);
  glow.addColorStop(0, ink(12));
  glow.addColorStop(0.23, ink(26));
  glow.addColorStop(0.5, ink(18));
  glow.addColorStop(0.77, ink(26));
  glow.addColorStop(1, ink(12));
  c.fillStyle = ink(3);
  c.fillRect(0, 0, w, h);
  shape(
    [
      [-half, 0, 0],
      [half, 0, 0],
      [half, 1.5, end],
      [-half, 1.5, end],
    ],
    glow,
  );

  for (const sign of [-1, 1]) {
    const x = sign * half;
    shape(
      [
        [x, 0, 0],
        [x, 6, 0],
        [x, 6, end],
        [x, 1.5, end],
      ],
      ink(11),
    );
    for (let rib = 0; rib < 24; rib++) {
      const z = end - 0.3 - rib * 0.61;
      const base = Math.max(0.1, (z - 2.8) * 0.115);
      shape(
        [
          [x, base, z],
          [x, 5.7, z],
          [x, 5.7, z + 0.14],
          [x, base, z + 0.14],
        ],
        warm(38),
      );
      const lip = x - sign * 0.036;
      shape(
        [
          [lip, base, z + 0.045],
          [lip, 5.7, z + 0.045],
          [lip, 5.7, z + 0.088],
          [lip, base, z + 0.088],
        ],
        colors.ink,
      );
    }
  }

  shape(
    [
      [-half, 0, 0],
      [half, 0, 0],
      [half, 6, 0],
      [-half, 6, 0],
    ],
    ink(6),
  );
  const panel: Point[] = [
    [-4.9, 4.65, 0.08],
    [4.9, 4.65, 0.08],
    [4.9, 0.85, 0.08],
    [-4.9, 0.85, 0.08],
  ];
  // Sweep strips across the physical screen so yaw keeps its perspective.
  const slices = 28;
  for (let i = 0; i < slices; i++) {
    const a = i / slices;
    const b = (i + 1) / slices;
    const u = lerp(panel[0][0], panel[1][0], a);
    const v = lerp(panel[0][0], panel[1][0], b);
    const corners = [
      eye([u, panel[0][1], 0.08]),
      eye([v, panel[0][1], 0.08]),
      eye([u, panel[2][1], 0.08]),
    ];
    if (corners.some((corner) => corner[2] <= near)) {
      continue;
    }
    const [p, q, r] = corners.map(screen);
    c.save();
    c.transform(q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1], p[0], p[1]);
    c.drawImage(artwork, 800 * a, 0, 800 / slices + 0.1, 360, 0, 0, 1.015, 1);
    c.restore();
  }

  shape(
    [
      [-5.65, 0.27, 0.18],
      [5.65, 0.27, 0.18],
      [5.65, 0.2, 1.32],
      [-5.65, 0.2, 1.32],
    ],
    glow,
  );
  for (let row = 0; row < 8; row++) {
    const y = floorY(row);
    const z = seatZ(row);
    shape(
      [
        [-half, y, z - 0.62],
        [half, y, z - 0.62],
        [half, y, z + 0.65],
        [-half, y, z + 0.65],
      ],
      glow,
    );
    shape(
      [
        [-half, y, z - 0.62],
        [-half, y - 0.19, z - 0.62],
        [half, y - 0.19, z - 0.62],
        [half, y, z - 0.62],
      ],
      ink(7),
    );
    for (let column = 0; column < 12; column++) {
      const x = seatX(column);
      const shell =
        row === pair.row &&
        (column === pair.column || column === pair.column + 1);
      const base = ink(9);
      const back = ink(shell ? 27 : 21);
      shape(
        [
          [x - 0.34, y + 0.48, z - 0.33],
          [x + 0.34, y + 0.48, z - 0.33],
          [x + 0.34, y + 0.48, z + 0.19],
          [x - 0.34, y + 0.48, z + 0.19],
        ],
        ink(19),
      );
      shape(
        [
          [x - 0.35, y + 0.11, z + 0.3],
          [x + 0.35, y + 0.11, z + 0.3],
          [x + 0.38, y + 0.73, z + 0.32],
          [x + 0.35, y + 0.94, z + 0.34],
          [x + 0.27, y + 1.08, z + 0.36],
          [x + 0.13, y + 1.12, z + 0.37],
          [x - 0.13, y + 1.12, z + 0.37],
          [x - 0.27, y + 1.08, z + 0.36],
          [x - 0.35, y + 0.94, z + 0.34],
          [x - 0.38, y + 0.73, z + 0.32],
        ],
        back,
      );
      shape(
        [
          [x - 0.36, y + 0.94, z + 0.34],
          [x - 0.27, y + 1.08, z + 0.36],
          [x - 0.13, y + 1.12, z + 0.37],
          [x + 0.13, y + 1.12, z + 0.37],
          [x + 0.27, y + 1.08, z + 0.36],
          [x + 0.36, y + 0.94, z + 0.34],
          [x + 0.25, y + 1.047, z + 0.365],
          [x + 0.125, y + 1.082, z + 0.377],
          [x - 0.125, y + 1.082, z + 0.377],
          [x - 0.25, y + 1.047, z + 0.365],
        ],
        ink(29),
      );
      shape(
        [
          [x - 0.38, y + 0.7, z - 0.27],
          [x - 0.29, y + 0.7, z - 0.27],
          [x - 0.29, y + 0.74, z + 0.29],
          [x - 0.38, y + 0.74, z + 0.29],
        ],
        base,
      );
    }
  }
  // Pin lights sit on the same ceiling plane and pan with the room.
  for (const x of [-4.2, -2.35, 0, 2.35, 4.2]) {
    for (const z of [1.7, 4.2, 6.65, 9.1, 11.55]) {
      const q = eye([x, 5.74, z]);
      if (q[2] <= near) {
        continue;
      }
      const [u, v] = screen(q);
      const radius = Math.min(9, (lens / q[2]) * 0.046);
      const bulb = c.createRadialGradient(u, v, 0, u, v, radius);
      bulb.addColorStop(0, colors.ink);
      bulb.addColorStop(0.22, warm(86));
      bulb.addColorStop(1, "transparent");
      c.fillStyle = bulb;
      c.fillRect(u - radius, v - radius, radius * 2, radius * 2);
    }
  }
  const vignette = c.createRadialGradient(
    w / 2,
    h * 0.43,
    h * 0.16,
    w / 2,
    h * 0.46,
    Math.max(h * 0.69, w * 0.57),
  );
  vignette.addColorStop(0, "transparent");
  vignette.addColorStop(1, ink(3));
  c.globalAlpha = 0.72;
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
}
