import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Local coordinates: x about the cup axis, y down from the mark, z toward the viewer.
type Point = [number, number];
type Section = [
  y: number,
  halfWidth: number,
  halfDepth: number,
  offset?: number,
];

export function studio() {
  const parts = new Map<string, BufferGeometry[]>();
  function add(color: string, geometry: BufferGeometry) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.deleteAttribute("uv");
    flat.computeVertexNormals();
    const batch = parts.get(color) ?? [];
    batch.push(flat);
    parts.set(color, batch);
  }
  function plate(
    color: string,
    points: Point[],
    back: number,
    front: number,
    hole?: Point[],
  ) {
    const path = (p: Point[]) => p.map(([x, y]) => new Vector2(x, -y));
    const shape = new Shape(path(points));
    if (hole) {
      shape.holes.push(new Path(path(hole)));
    }
    add(
      color,
      new ExtrudeGeometry(shape, {
        bevelEnabled: false,
        depth: front - back,
      }).translate(0, 0, back),
    );
  }
  function ball(color: string, x: number, y: number, z: number, r: number) {
    add(color, new SphereGeometry(r, 12, 8).translate(x, -y, z));
  }
  function rod(
    color: string,
    from: [number, number, number],
    to: [number, number, number],
    radius: number,
  ) {
    const start = new Vector3(...from);
    const end = new Vector3(...to);
    start.y *= -1;
    end.y *= -1;
    const center = start.clone().lerp(end, 0.5);
    const geo = new CylinderGeometry(
      radius,
      radius,
      start.distanceTo(end) + 0.5,
      8,
    );
    geo.rotateX(Math.PI / 2);
    geo.lookAt(end.sub(start));
    add(color, geo.translate(center.x, center.y, center.z));
  }
  // Equal vertex counts keep every seam welded. Eight corners for a folded
  // band; use the round profile only where the knit curves around a dome.
  function wrap(color: string, sections: Section[], round = false) {
    const rings = sections.map(([y, w, d, offset = 0]) => {
      const cut = Math.min(14, d * 0.22);
      const corners: Point[] = [
        [-w + cut, d],
        [w - cut, d],
        [w, d - cut],
        [w, -d + cut],
        [w - cut, -d],
        [-w + cut, -d],
        [-w, -d + cut],
        [-w, d - cut],
      ];
      const circle = Array.from({ length: 16 }, (_, i): Point => {
        const a = ((i + 0.5) * Math.PI) / 8;
        return [w * Math.sin(a), d * Math.cos(a)];
      });
      return (round ? circle : corners).map(([x, z]) => [x + offset, -y, z]);
    });
    const faces: number[] = [];
    for (const [j, ring] of rings.entries()) {
      const next = rings[j + 1];
      for (const [i, p] of ring.entries()) {
        const k = (i + 1) % ring.length;
        if (next) {
          faces.push(
            ...p,
            ...next[k],
            ...next[i],
            ...p,
            ...ring[k],
            ...next[k],
          );
        }
        if (i > 0 && k > 0) {
          if (!j) {
            faces.push(...ring[0], ...p, ...ring[k]);
          }
          if (!next) {
            faces.push(...ring[0], ...ring[k], ...p);
          }
        }
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(faces, 3));
    add(color, geo);
  }
  function finish() {
    const group = new Group();
    for (const [color, batch] of parts) {
      const geometry = mergeGeometries(batch);
      const surface = new MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: 1,
        side: DoubleSide,
      });
      group.add(new Mesh(geometry, surface));
    }
    return group;
  }
  return { ball, finish, plate, rod, wrap };
}
export type Studio = ReturnType<typeof studio>;

// Keep the material's graphite value, borrowing just the hue of the hood.
export function reflectedTint(graphite: string, fabric: string) {
  const base = new Color(graphite);
  const tint = new Color(fabric);
  const value = ({ r, g, b }: Color) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  tint.multiplyScalar(value(base) / Math.max(value(tint), 0.001));
  return `#${base.lerp(tint, 0.27).multiplyScalar(0.82).getHexString()}`;
}

// Centre the taller seasonal models 50 units higher than the 512px mark.
// The lid's two shoulders are the original y=213..279, not a second band.
export const lidBottom = 279 - 50;
export function fittedBrim({ wrap }: Studio, color: string, d: number) {
  wrap(color, [
    [lidBottom - 66, 169, d + 17],
    [lidBottom - 58, 181, d + 25],
    [lidBottom - 8, 181, d + 25],
    [lidBottom, 173, d + 17],
  ]);
}

export function openHood(
  { plate }: Studio,
  d: number,
  color: string,
  graphite: string,
  crown: Point[] = [],
) {
  const hood: [number, number][] = [
    ...crown,
    [126, 110],
    [158, 164],
    [169, 213],
    [181, 213],
    [181, 279],
    [150, 279],
    [131, 421],
    [-131, 421],
    [-150, 279],
    [-181, 279],
    [-181, 213],
    [-169, 213],
    [-158, 164],
    [-126, 110],
  ];
  plate(color, hood, -d, d - 11);
  plate(color, hood, d - 11, d + 12, [
    [-93, 139],
    [93, 139],
    [132, 178],
    [132, 325],
    [116, 383],
    [75, 401],
    [-75, 401],
    [-116, 383],
    [-132, 325],
    [-132, 178],
  ]);
  plate(
    reflectedTint(graphite, color),
    [
      [-137, 132],
      [137, 132],
      [137, 324],
      [109, 406],
      [-109, 406],
      [-137, 324],
    ],
    d - 11,
    d,
  );
}
