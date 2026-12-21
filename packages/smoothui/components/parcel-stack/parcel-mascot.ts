import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  type PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { DURATION } from "../../lib/animation";
import type { ParcelMark } from "./parcel-config";

const MASCOT_REACTION_MS = DURATION.complex * 1000;
const BLINK_MS = 208;
const SIZE = 256;

export function parcelMascot(
  geometry: PlaneGeometry,
  shape: ParcelMark,
  ink: string,
) {
  const { silhouette, mouth, eyes } = shape;
  const bodyPath = new Path2D(silhouette);
  const mouthPath = new Path2D(mouth);
  const eyePaths = eyes.map((path) => new Path2D(path));
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Parcel logomark needs Canvas 2D");
  }
  const ctx = context;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const material = new MeshStandardMaterial({
    alphaTest: 0.14,
    alphaToCoverage: true,
    map,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    roughness: 0.96,
  });
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  let targetX = 0;
  let targetY = 0;
  let eyeX = 0;
  let eyeY = 0;
  let blinkAt = Number.NEGATIVE_INFINITY;
  let reactionAt = Number.NEGATIVE_INFINITY;
  let strength = 0;
  let painted = "";

  function paint(x: number, y: number, openness: number, reaction: number) {
    const key = [x, y, openness, reaction].join(",");
    if (key === painted) {
      return;
    }
    painted = key;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.save();
    ctx.scale(SIZE / 512, SIZE / 512);
    ctx.fillStyle = ink;
    ctx.fill(bodyPath);
    // The features are holes in the ink: the real cardboard remains visible.
    ctx.globalCompositeOperation = "destination-out";
    ctx.save();
    ctx.translate(x, 256 + y);
    ctx.scale(1, openness);
    ctx.translate(0, -256);
    for (const eye of eyePaths) {
      ctx.fill(eye);
    }
    ctx.restore();
    ctx.translate(248 + x * 0.25, 371 + y * 0.2);
    ctx.scale(1 - reaction * 0.31, 1 + reaction * 0.95);
    ctx.translate(-248, -371);
    ctx.fill(mouthPath);
    ctx.restore();
    map.needsUpdate = true;
  }

  paint(0, 0, 1, 0);

  return {
    blink(now: number) {
      if (now - blinkAt > BLINK_MS) {
        blinkAt = now;
      }
    },
    dispose() {
      map.dispose();
      material.dispose();
    },
    gaze(x: number, y: number) {
      targetX = x;
      targetY = y;
    },
    mesh,
    react(now: number, force: number) {
      if (now - reactionAt > 140) {
        reactionAt = now;
        blinkAt = now;
        strength = Math.min(1, force);
      }
    },
    reset() {
      targetX = 0;
      targetY = 0;
      eyeX = 0;
      eyeY = 0;
      blinkAt = Number.NEGATIVE_INFINITY;
      reactionAt = Number.NEGATIVE_INFINITY;
      paint(0, 0, 1, 0);
    },
    update(now: number, dt: number) {
      const ease = 1 - Math.exp(-19 * dt);
      eyeX += (targetX - eyeX) * ease;
      eyeY += (targetY - eyeY) * ease;
      const blink = Math.min(1, (now - blinkAt) / BLINK_MS);
      const reaction = Math.min(1, (now - reactionAt) / MASCOT_REACTION_MS);
      const opening = 1 - 0.91 * Math.sin(Math.PI * blink) ** 2;
      const widen = strength * Math.sin(Math.PI * reaction) ** 2;
      paint(
        Math.round(eyeX),
        Math.round(eyeY),
        Math.round(opening * 50) / 50,
        Math.round(widen * 32) / 32,
      );
      return (
        blink < 1 ||
        reaction < 1 ||
        Math.hypot(eyeX - targetX, eyeY - targetY) > 0.3
      );
    },
  };
}
