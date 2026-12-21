import type { XY } from "./solid";
export function cameraPose(head: XY, turn: number, inspectedAngle: number) {
  if (inspectedAngle) {
    return { pitch: 0.13, roll: 0, yaw: (inspectedAngle * Math.PI) / 180 };
  }
  const restingYaw = 0.26 * Math.max(0, 1 - 2.8 * Math.abs(head.x));
  return {
    pitch: turn * (0.17 - head.y * 0.244),
    roll: -0.044 * head.x * turn,
    yaw: turn * (restingYaw + head.x * 0.314),
  };
}

export function eyeHeight(
  eyes: XY,
  turn: number,
  small: boolean,
  inspecting: boolean,
) {
  const eccentricity = Math.max(0, (Math.hypot(eyes.x, eyes.y) - 0.15) / 0.85);
  const squint = inspecting
    ? 1
    : Math.max(0.4, 1 - 0.432 * eccentricity - 0.2016 * Math.abs(eyes.y));
  return squint * (small ? 1 - 0.82 * Math.sin(Math.PI * turn) ** 4 : 1);
}
