export function advanceBelt(
  position: number,
  velocity: number,
  goal: number,
  elapsed: number,
  span: number,
) {
  if (!(span > 0) || elapsed <= 0) {
    return { position, velocity };
  }
  const next = velocity + (goal - velocity) * (1 - Math.exp(-elapsed / 115));
  const displacement = position + (elapsed / 2000) * (velocity + next);
  return {
    position: -(((-displacement % span) + span) % span),
    velocity: next,
  };
}
