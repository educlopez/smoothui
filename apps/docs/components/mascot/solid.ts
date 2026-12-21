export interface XY {
  x: number;
  y: number;
}
export interface XYZ extends XY {
  z: number;
}
export interface Camera {
  pitch: number;
  roll: number;
  yaw: number;
}

export const CENTER = 256;
export const BASE_LIGHT = { x: -0.34, y: -0.52, z: 0.78 };

export interface SolidMaterial {
  bevel: number;
  bulge: number;
  depth: number;
  specular: number;
  taper: number;
}

const fmt = (n: number) => n.toFixed(2);
const vector = (a: XYZ, b: XYZ) => ({
  x: b.x - a.x,
  y: b.y - a.y,
  z: b.z - a.z,
});

function cross(a: XYZ, b: XYZ): XYZ {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function sampleOutline(path: SVGPathElement) {
  const count = 156;
  const length = path.getTotalLength();
  return Array.from({ length: count }, (_, i) => {
    const { x, y } = path.getPointAtLength((i * length) / count);
    return { x: x - CENTER, y: y - CENTER };
  });
}

export function cameraRotation(camera: Camera) {
  const cy = Math.cos(camera.yaw);
  const sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const cr = Math.cos(camera.roll);
  const sr = Math.sin(camera.roll);

  return ({ x, y, z }: XYZ) => {
    const u = x * cy + z * sy;
    const w = z * cy - x * sy;
    const v = y * cp - w * sp;
    return { x: u * cr - v * sr, y: u * sr + v * cr, z: y * sp + w * cp };
  };
}

export function projectSolid(
  contour: XY[],
  camera: Camera,
  amount: number,
  material: SolidMaterial,
) {
  const rotate = cameraRotation(camera);

  const horizontal = rotate({ x: 1, y: 0, z: 0 });
  const vertical = rotate({ x: 0, y: 1, z: 0 });
  const frontDepth = material.depth * amount * 0.5;
  const backDepth = -frontDepth;
  const shift = (value: number) => rotate({ x: 0, y: 0, z: value });
  const matrix = (offset: XYZ, scale = 1) => {
    const tx = CENTER + offset.x - CENTER * scale * (horizontal.x + vertical.x);
    const ty = CENTER + offset.y - CENTER * scale * (horizontal.y + vertical.y);
    return `matrix(${(horizontal.x * scale).toFixed(6)} ${(horizontal.y * scale).toFixed(6)} ${(vertical.x * scale).toFixed(6)} ${(vertical.y * scale).toFixed(6)} ${fmt(tx)} ${fmt(ty)})`;
  };
  const taper = 1 - material.taper * amount;
  const walls: { d: string; id: number; tone: number; z: number }[] = [];
  if (amount > 0.004 && contour.length) {
    const bevel = material.bevel * amount;
    const bulge = material.bulge * amount;
    const rings = [
      { scale: taper, z: backDepth },
      { scale: taper + bulge, z: backDepth + bevel },
      { scale: 1 + bulge, z: frontDepth - bevel },
      { scale: 1, z: frontDepth },
    ].map(({ scale, z }) =>
      contour.map((p) => rotate({ x: p.x * scale, y: p.y * scale, z })),
    );

    const winding = Math.sign(
      contour.reduce((sum, p, i) => {
        const q = contour[(i + 1) % contour.length];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    );

    for (let ring = 0; ring < rings.length - 1; ring++) {
      const low = rings[ring];
      const high = rings[ring + 1];
      for (let i = 0; i < low.length; i++) {
        const j = (i + 1) % low.length;
        const points = [low[i], low[j], high[j], high[i]];
        const [a, b, c] = points;
        const n = cross(vector(a, b), vector(a, c));
        const l = Math.hypot(n.x, n.y, n.z);
        if (!l || (n.z * winding) / l < 0.006) {
          continue;
        }
        const light =
          ((n.x * BASE_LIGHT.x + n.y * BASE_LIGHT.y + n.z * BASE_LIGHT.z) *
            winding) /
          l;
        const specular = Math.max(0, light) ** 3;
        const reflected = Math.max(0, (-n.y * winding) / l);
        const tone =
          4 *
          Math.round(
            (30 +
              56 * Math.max(0, light) +
              material.specular * specular +
              reflected * 12) /
              4,
          );
        walls.push({
          d: `M${points.map((p) => `${fmt(p.x + CENTER)} ${fmt(p.y + CENTER)}`).join("L")}Z`,
          id: ring * contour.length + i,
          tone,
          z: points.reduce((sum, p) => sum + p.z / 4, 0),
        });
      }
    }
  }

  const bands: { d: string; id: number; tone: number }[] = [];
  for (const { d, id, tone } of walls.sort((a, b) => a.z - b.z)) {
    const row = bands.at(-1);
    if (row?.tone === tone) {
      row.d += d;
    } else {
      bands.push({ d, id, tone });
    }
  }
  return {
    back: matrix(shift(backDepth), taper),
    bands,
    face: matrix(shift(frontDepth)),
    frontVisible: rotate({ x: 0, y: 0, z: 1 }).z > 0.006,
  };
}
