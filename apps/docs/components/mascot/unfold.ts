import { type Group, Mesh } from "three";

// The eyes are the registration point. Fold the vertices of each solid into
// a flat tapered cup; let the crown and outer accessories expand on reveal.
export function prepareUnfold(shell: Group, center: number) {
  const influences: number[][] = [];
  for (const mesh of shell.children) {
    if (!(mesh instanceof Mesh)) {
      continue;
    }
    const { geometry } = mesh;
    const source = geometry.getAttribute("position");
    const folded = source.clone();
    for (let i = 0; i < source.count; i++) {
      const x = source.getX(i);
      const y = -source.getY(i);
      const above = y < center;
      const t = Math.min(
        1,
        Math.abs(y - center) / (above ? center + 60 : 540 - center),
      );
      const radius = above ? 162 * Math.sqrt(1 - t * t) : 159 - 50 * t;
      const u = Math.max(-radius, Math.min(radius, x));
      folded.setXYZ(i, u, -center + (above ? 162 : -216) * t, source.getZ(i));
    }
    geometry.morphAttributes.position = [folded];
    mesh.updateMorphTargets();
    if (mesh.morphTargetInfluences) {
      influences.push(mesh.morphTargetInfluences);
    }
  }
  const restingY = shell.position.y;
  return (amount: number) => {
    const mix = amount * amount * (3 - 2 * amount);
    for (const weights of influences) {
      weights[0] = 1 - mix;
    }
    shell.scale.z = 0.035 + 0.965 * mix;
    shell.position.y = center + (restingY - center) * mix;
  };
}
