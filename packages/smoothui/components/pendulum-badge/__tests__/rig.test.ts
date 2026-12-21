import { Vector3 } from "three";
import { beforeAll, expect, it } from "vitest";
import {
  applyWebbingTension,
  createRig,
  HOOK,
  loadPhysics,
  ORIGIN,
  ROPE_REST,
} from "../rig";

beforeAll(loadPhysics);

it("stores downward tension and releases it as upward movement", () => {
  const { body, end, points, world } = createRig();
  const tick = (pull: number) => {
    body.resetForces(false);
    end.resetForces(false);
    applyWebbingTension(end, true);
    if (pull) {
      body.addForce({ x: 0, y: -pull, z: 0 }, true);
    }
    world.step();
  };
  try {
    for (let i = 0; i < 150; i++) {
      tick(0);
    }
    const rest = body.translation().y;
    for (let i = 0; i < 120; i++) {
      tick(62);
    }
    const held = body.translation().y;
    const stretch = new Vector3().copy(end.translation()).distanceTo(ORIGIN);
    expect(stretch).toBeGreaterThan(ROPE_REST + 0.3);
    expect(stretch).toBeLessThan(2.84);
    expect(held).toBeLessThan(rest - 0.3);
    expect(points[0].translation().y).toBeCloseTo(ORIGIN.y);
    let upward = held;
    for (let i = 0; i < 45; i++) {
      tick(0);
      upward = Math.max(upward, body.translation().y);
    }
    expect(upward).toBeGreaterThan(held + 0.38);
    const clip = new Vector3(0, HOOK, 0)
      .applyQuaternion(body.rotation())
      .add(body.translation());
    expect(clip.distanceTo(end.translation())).toBeLessThan(0.055);
  } finally {
    world.free();
  }
});
