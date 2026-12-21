import { describe, expect, it } from "vitest";
import {
  advanceBody,
  connectPath,
  type GelBody,
  prepareContacts,
  pressNeighbors,
  REST,
} from "../gel-motion";

function straightStroke(y: number): GelBody {
  const count = 50;
  const segments = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    segments.set([i * 2, y, i * 2 + 2, y], i * 4);
  }
  return {
    anchor: { x: 2, y },
    count,
    neighbors: connectPath(segments, count),
    pose: segments.slice(),
    pull: REST,
    revision: 0,
    segments,
    speed: new Float32Array(segments.length),
    target: REST,
    tint: [1, 0.4, 0.5],
  };
}

describe("Gel Type motion", () => {
  it("pulls the near stroke further, overshoots and returns to the exact rest path", () => {
    const body = straightStroke(0);
    body.target = { x: 0, y: 30 };
    for (let i = 0; i < 30; i++) {
      advanceBody(body, 1 / 60, 0.8, true);
    }
    expect(body.pose[1]).toBeGreaterThan(20);
    expect(body.pose.at(-1)).toBeLessThan(10);

    body.target = REST;
    let recoil = 0;
    for (let i = 0; i < 150; i++) {
      advanceBody(body, 1 / 60, 0.8, false);
      recoil = Math.min(recoil, body.pose[1]);
    }
    expect(recoil).toBeLessThan(-3);
    expect(body.pose).toEqual(body.segments);
  });

  it("preserves overlap at rest and wakes the next glyph on deeper contact", () => {
    const first = straightStroke(0);
    const second = straightStroke(17);
    const contacts = prepareContacts([first, second], 21);
    const active = new Set([first]);
    pressNeighbors(contacts, active, first, 1 / 60);
    expect(active.has(second)).toBe(false);

    for (let i = 1; i < first.pose.length; i += 2) {
      first.pose[i] += 7;
    }
    pressNeighbors(contacts, active, first, 1 / 60);
    expect(active.has(second)).toBe(true);
    expect(second.speed.some((speed, i) => i % 2 === 1 && speed > 0)).toBe(
      true,
    );
  });
});
