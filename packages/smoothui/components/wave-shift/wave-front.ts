export type Direction = "center" | "right" | "up";

export function waveFront(
  progress: number,
  direction: Direction,
  origin: number,
) {
  const t = Math.max(0, Math.min(1, progress));
  const pulse = Math.sin(Math.PI * t);
  if (direction === "center") {
    return `circle(${(t * 145).toFixed(3)}% at ${origin}% ${origin}%)`;
  }
  const right = direction === "right";
  const points = Array.from({ length: 33 }, (_, index) => {
    const u = index / 32;
    const distance = (u - origin / 100) * 2.5;
    const arc =
      0.19 * Math.cos(distance * 1.8 - t) - 0.04 * Math.sin(distance * 3);
    const edge = Math.min(100, Math.max(0, (t + pulse * arc) * 100)).toFixed(2);
    return right
      ? `${edge}% ${u * 100}%`
      : `${u * 100}% ${100 - Number(edge)}%`;
  });
  return `polygon(${right ? "0% 0%" : "0% 100%"},${points.join(",")},${right ? "0% 100%" : "100% 100%"})`;
}
