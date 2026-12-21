export const wrapIndex = (index: number, total: number) =>
  total > 0 ? ((index % total) + total) % total : 0;

export function railOffset(
  index: number,
  cursor: number,
  total: number,
  loop: boolean,
) {
  const offset = index - cursor;
  if (!loop || total < 2) {
    return offset;
  }
  return wrapIndex(offset + total / 2, total) - total / 2;
}

export function railPose(
  offset: number,
  spacing: number,
  depth: number,
  rotation: number,
  scaleStep: number,
) {
  const distance = Math.abs(offset);
  return {
    angle: -Math.sign(offset) * Math.min(74, distance * rotation),
    opacity: Math.max(0, Math.min(1, (2 - distance) * 2.3)),
    scale: Math.max(0.47, 1 - distance * scaleStep),
    x: offset * spacing,
    z: -distance * depth,
  };
}
