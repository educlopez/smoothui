const BASELINE = 2;

function lobe(y: number, centre: number, span: number) {
  const relative = Math.abs(y - centre) / span;
  return relative < 1 ? (1 + Math.cos(Math.PI * relative)) / 2 : 0;
}

interface RailShape {
  active: number;
  height: number;
  hover: number;
  hoverStrength: number;
  span: number;
  strength: number;
}

export function railX(
  y: number,
  { active, hover, hoverStrength, span, strength }: RailShape,
) {
  const a = lobe(y, active, span) * strength;
  const h = lobe(y, hover, span * 0.92) * hoverStrength;
  // A soft union prevents a double bump when hover meets the active section.
  return BASELINE + 7 * (a + h - a * h);
}

export function makeRail(shape: RailShape) {
  const end = Math.max(0, shape.height);
  const x = (y: number) => railX(y, shape);
  let d = `M ${x(0).toFixed(2)} 0`;
  const step = Math.max(3, end / 180);
  const derivative = (v: number) => (x(v + 0.125) - x(v - 0.125)) * 4;
  for (let y = 0; y < end; y += step) {
    const next = Math.min(end, y + step);
    const third = (next - y) / 3;
    d += ` C ${(x(y) + derivative(y) * third).toFixed(2)} ${(y + third).toFixed(2)}, ${(x(next) - derivative(next) * third).toFixed(2)} ${(next - third).toFixed(2)}, ${x(next).toFixed(2)} ${next.toFixed(2)}`;
  }
  return d;
}
