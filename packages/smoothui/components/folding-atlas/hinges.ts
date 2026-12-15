const CHOREOGRAPHY = [
  { delay: 0.19, direction: -1 },
  { delay: 0.04, direction: 1 },
  { delay: 0, direction: -1 },
  { delay: 0.13, direction: 1 },
] as const;

const PANEL_WIDTH = 0.25;

export function atlasHinges(progress: number) {
  let x = 0;
  let z = 0;
  const leaves = CHOREOGRAPHY.map(({ direction, delay }) => {
    const t = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
    const degrees = direction * (76 * (1 - t) ** 1.15);
    const angle = (degrees * Math.PI) / 180;
    const leaf = { degrees, x, z };
    x += PANEL_WIDTH * Math.cos(angle);
    z -= PANEL_WIDTH * Math.sin(angle);
    return leaf;
  });
  const [, , spine] = leaves;
  return leaves.map((leaf) => ({
    ...leaf,
    x: leaf.x - x / 2 + 0.5,
    z: leaf.z - spine.z,
  }));
}
