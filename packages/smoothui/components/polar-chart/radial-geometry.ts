/**
 * Polar geometry shared by the radial chart and the gauge. Angles are in degrees, 0 at 12 o'clock, growing clockwise;
 * the SVG y axis points down, so a point at angle `a` and radius `r` sits at `(r·sin a, −r·cos a)`.
 */
import { scaleLinear, scaleRadial } from "d3-scale";

export const DEG = Math.PI / 180;

/** A point at `angle` degrees and `radius` pixels from the centre. */
export function polarToCartesian(
  angle: number,
  radius: number,
): { x: number; y: number } {
  const a = angle * DEG;
  // Rounded like polarPoint, so server and browser write the same attribute.
  return {
    x: Math.round(radius * Math.sin(a) * 1000) / 1000 || 0,
    y: Math.round(-radius * Math.cos(a) * 1000) / 1000 || 0,
  };
}

/** Angle in degrees (0 at 12 o'clock, clockwise, 0–360) of a point relative to the centre. */
export function cartesianToAngle(x: number, y: number): number {
  const a = Math.atan2(x, -y) / DEG;
  return (a + 360) % 360;
}

/** The angle equivalent to `angle` (±360·k) that lies in `[start, start + 360)`. */
export function normalizeAngleFrom(angle: number, start: number): number {
  let a = angle;
  while (a < start) {
    a += 360;
  }
  while (a >= start + 360) {
    a -= 360;
  }
  return a;
}

/** The value of a datum key as a finite number, or null. */
export function radialNumberAt(
  datum: Record<string, unknown> | undefined,
  key: string,
): number | null {
  if (!datum) {
    return null;
  }
  const raw = datum[key];
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}

/** Bounding box of an arc of the unit circle, centre included. */
export function arcBoundingBox(
  startAngle: number,
  endAngle: number,
): { minX: number; minY: number; maxX: number; maxY: number } {
  const span = endAngle - startAngle;
  if (Math.abs(span) >= 360) {
    return { maxX: 1, maxY: 1, minX: -1, minY: -1 };
  }
  const lo = Math.min(startAngle, endAngle);
  const hi = Math.max(startAngle, endAngle);
  const points = [
    { x: 0, y: 0 },
    polarToCartesian(lo, 1),
    polarToCartesian(hi, 1),
  ];
  const firstCardinal = Math.ceil(lo / 90) * 90;
  for (let a = firstCardinal; a <= hi; a += 90) {
    points.push(polarToCartesian(a, 1));
  }
  return {
    maxX: Math.max(...points.map((p) => p.x)),
    maxY: Math.max(...points.map((p) => p.y)),
    minX: Math.min(...points.map((p) => p.x)),
    minY: Math.min(...points.map((p) => p.y)),
  };
}

/**
 * SVG path of an annular sector between two radii and two angles (degrees). A zero inner radius draws a wedge. Full
 * turns are drawn as two half arcs so the path closes.
 */
export function radialArcPath(
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const span = endAngle - startAngle;
  if (Math.abs(span) < 1e-6 || outerRadius <= innerRadius) {
    return "";
  }
  if (Math.abs(span) >= 359.999) {
    const ring = (r: number, direction: 0 | 1) => {
      const a = polarToCartesian(startAngle, r);
      const b = polarToCartesian(startAngle + 180, r);
      return `M${a.x},${a.y}A${r},${r} 0 1 ${direction} ${b.x},${b.y}A${r},${r} 0 1 ${direction} ${a.x},${a.y}Z`;
    };
    return innerRadius > 0
      ? `${ring(outerRadius, 1)}${ring(innerRadius, 0)}`
      : ring(outerRadius, 1);
  }
  const large = Math.abs(span) > 180 ? 1 : 0;
  const sweep = span > 0 ? 1 : 0;
  const o0 = polarToCartesian(startAngle, outerRadius);
  const o1 = polarToCartesian(endAngle, outerRadius);
  if (innerRadius <= 0) {
    return `M0,0L${o0.x},${o0.y}A${outerRadius},${outerRadius} 0 ${large} ${sweep} ${o1.x},${o1.y}Z`;
  }
  const i1 = polarToCartesian(endAngle, innerRadius);
  const i0 = polarToCartesian(startAngle, innerRadius);
  return `M${o0.x},${o0.y}A${outerRadius},${outerRadius} 0 ${large} ${sweep} ${o1.x},${o1.y}L${i1.x},${i1.y}A${innerRadius},${innerRadius} 0 ${large} ${1 - sweep} ${i0.x},${i0.y}Z`;
}

/** A wedge from the centre, for clip paths that sweep an arc in. */
export function radialWedgePath(
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  return radialArcPath(0, radius, startAngle, endAngle);
}

/** SVG path of an open arc stroke along `radius`, from `startAngle` to `endAngle`. */
export function radialStrokePath(
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  const span = endAngle - startAngle;
  if (Math.abs(span) < 1e-6 || radius <= 0) {
    return "";
  }
  if (Math.abs(span) >= 359.999) {
    const a = polarToCartesian(startAngle, radius);
    const b = polarToCartesian(startAngle + 180, radius);
    return `M${a.x},${a.y}A${radius},${radius} 0 1 1 ${b.x},${b.y}A${radius},${radius} 0 1 1 ${a.x},${a.y}`;
  }
  const p0 = polarToCartesian(startAngle, radius);
  const p1 = polarToCartesian(endAngle, radius);
  return `M${p0.x},${p0.y}A${radius},${radius} 0 ${Math.abs(span) > 180 ? 1 : 0} ${span > 0 ? 1 : 0} ${p1.x},${p1.y}`;
}

/**
 * A value → radius scale where the area between the base and a value grows with the value (`scaleRadial`), clamped
 * to the band.
 */
export function createRadialScale({
  minValue = 0,
  maxValue,
  innerRadius,
  outerRadius,
}: {
  minValue?: number;
  maxValue: number;
  innerRadius: number;
  outerRadius: number;
}): (value: number) => number {
  const hi = maxValue > minValue ? maxValue : minValue + 1;
  const scale = scaleRadial()
    .domain([minValue, hi])
    .range([innerRadius, outerRadius])
    .clamp(true);
  return (value: number) => scale(value) ?? innerRadius;
}

/** A domain rounded outward to nice tick values. */
export function niceDomain(
  lo: number,
  hi: number,
  nice = true,
): [number, number] {
  const a = Number.isFinite(lo) ? lo : 0;
  let b = Number.isFinite(hi) ? hi : 1;
  if (b <= a) {
    b = a + 1;
  }
  if (!nice) {
    return [a, b];
  }
  return scaleLinear().domain([a, b]).nice(5).domain() as [number, number];
}

/** Ticks inside a domain, for value rings and arc ticks. */
export function domainTicks(lo: number, hi: number, count: number): number[] {
  return scaleLinear().domain([lo, hi]).ticks(count);
}
