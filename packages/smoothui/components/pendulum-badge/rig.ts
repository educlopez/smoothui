import RAPIER from "@dimforge/rapier3d-compat";
import { Vector3 } from "three";

export const CARD_WIDTH = 1.72;
export const CARD_HEIGHT = 2.45;
export const HOOK = CARD_HEIGHT / 2 + 0.18;
export const ROPE_REST = 2.18;
export const ORIGIN = new Vector3(0, 3.08, 0);
const SEGMENTS = 5;
const MAX_LINK = 0.56;
const STEP = 1 / 120;
const ZERO = { x: 0, y: 0, z: 0 };

let initialized: Promise<void> | undefined;

export function loadPhysics() {
  initialized ??= RAPIER.init();
  return initialized;
}

export function createRig() {
  const world = new RAPIER.World({ x: 0, y: -14, z: 0 });
  world.timestep = STEP;
  world.numSolverIterations = 12;
  const anchor = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(ORIGIN.x, ORIGIN.y, ORIGIN.z),
  );
  const points = [anchor];
  for (let i = 1; i <= SEGMENTS; i++) {
    const node = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, ORIGIN.y - (ROPE_REST * i) / SEGMENTS, 0)
        .setLinearDamping(1.65),
    );
    world.createCollider(
      RAPIER.ColliderDesc.ball(0.048).setMass(0.055).setCollisionGroups(0),
      node,
    );
    world.createImpulseJoint(
      RAPIER.JointData.rope(MAX_LINK, ZERO, ZERO),
      points[i - 1],
      node,
      false,
    );
    points.push(node);
  }
  const end = points[SEGMENTS];
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, ORIGIN.y - ROPE_REST - HOOK, 0)
      .setAngularDamping(1.65)
      .setLinearDamping(0.9)
      .setAdditionalSolverIterations(6),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(CARD_WIDTH / 2, CARD_HEIGHT / 2, 0.055)
      .setMass(0.66)
      .setCollisionGroups(0),
    body,
  );
  world.createImpulseJoint(
    RAPIER.JointData.spherical(ZERO, { x: 0, y: HOOK, z: 0 }),
    end,
    body,
    false,
  );
  return { body, end, points, step: STEP, world };
}

export type BadgeRig = ReturnType<typeof createRig>;

const axis = new Vector3();
const velocity = new Vector3();

export function applyWebbingTension(end: BadgeRig["end"], wake: boolean) {
  axis.copy(end.translation()).sub(ORIGIN);
  const distance = axis.length();
  const stretch = distance - ROPE_REST;
  if (stretch <= 0) {
    return;
  }
  axis.multiplyScalar(1 / distance);
  const radialSpeed = velocity.copy(end.linvel()).dot(axis);
  const load = Math.max(0, stretch * 125 + radialSpeed * 4);
  end.addForce(axis.multiplyScalar(-load), load > 0.5 && wake);
}
