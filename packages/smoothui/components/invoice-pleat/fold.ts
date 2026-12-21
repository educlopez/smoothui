const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => value * value * (3 - 2 * value);

export function foldPose(progress: number) {
  const grow = ease(clamp(progress / 0.41));
  const top = ease(clamp((progress - 0.37) / 0.46));
  const bottom = ease(clamp((progress - 0.48) / 0.52));
  return {
    bottomAngle: -179 * (1 - bottom),
    grow,
    topAngle: 179 * (1 - top),
  };
}
