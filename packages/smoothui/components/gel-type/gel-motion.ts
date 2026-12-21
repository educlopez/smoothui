import type { Point } from "./glyphs";
import type { GelLayer } from "./material";

export const REST: Point = { x: 0, y: 0 };

export interface GelBody extends GelLayer {
  neighbors: Int16Array;
  speed: Float32Array;
  target: Point;
}

interface Contact {
  a: number;
  b: number;
  minimum: number;
}

interface Pair {
  contacts: Contact[];
  first: GelBody;
  second: GelBody;
}

export function prepareContacts(bodies: GelBody[], diameter: number): Pair[] {
  const pairs: Pair[] = [];
  for (const [i, first] of bodies.entries()) {
    for (const second of bodies.slice(i + 1)) {
      const contacts: Contact[] = [];
      for (let a = 0; a < first.count * 4; a += 8) {
        for (let b = 0; b < second.count * 4; b += 8) {
          const gap = Math.hypot(
            first.segments[a] - second.segments[b],
            first.segments[a + 1] - second.segments[b + 1],
          );
          const minimum = Math.min(diameter, gap - 1.8);
          if (minimum > diameter * 0.42 && gap < diameter + 42) {
            contacts.push({ a, b, minimum });
          }
        }
      }
      if (contacts.length) {
        pairs.push({ contacts, first, second });
      }
    }
  }
  return pairs;
}

export function pressNeighbors(
  pairs: Pair[],
  active: Set<GelBody>,
  held: GelBody | undefined,
  dt: number,
) {
  for (const { contacts, first, second } of pairs) {
    if (!(active.has(first) || active.has(second))) {
      continue;
    }
    let press: Contact | undefined;
    let depth = 1;
    for (const contact of contacts) {
      const { a, b, minimum } = contact;
      const gap = Math.hypot(
        second.pose[b] - first.pose[a],
        second.pose[b + 1] - first.pose[a + 1],
      );
      if (gap > 0.1 && minimum - gap > depth) {
        depth = minimum - gap;
        press = contact;
      }
    }
    if (!press) {
      continue;
    }
    const { a, b, minimum } = press;
    const gap = minimum - depth;
    const nx = (second.pose[b] - first.pose[a]) / gap;
    const ny = (second.pose[b + 1] - first.pose[a + 1]) / gap;
    const closing =
      (first.speed[a] - second.speed[b]) * nx +
      (first.speed[a + 1] - second.speed[b + 1]) * ny;
    const force = Math.max(0, Math.min(42, (depth * 250 + closing * 4) * dt));
    if (force < 0.25) {
      continue;
    }
    for (const [body, index, direction] of [
      [first, a, -1],
      [second, b, 1],
    ] as const) {
      // Apply the impulse to both copies of a welded point.
      for (
        let i = Math.max(0, index - 2);
        i <= Math.min(body.count * 4 - 2, index + 2);
        i += 2
      ) {
        const weight =
          body.pose[i] === body.pose[index] &&
          body.pose[i + 1] === body.pose[index + 1]
            ? 1
            : 0.24;
        const power = force * direction * weight * (body === held ? 0.36 : 1);
        body.speed[i] += nx * power;
        body.speed[i + 1] += ny * power;
      }
      active.add(body);
    }
  }
}

export function connectPath(points: Float32Array, count: number) {
  const links = new Int16Array(count * 4).fill(-1);
  const matches = (a: number, b: number) =>
    points[a] === points[b] && points[a + 1] === points[b + 1];
  for (let a = 0; a < count * 4; a += 4) {
    const b = a + 2;
    links[a + 1] = b;
    links[b] = a;
    if (a > 0 && matches(a, a - 2)) {
      links[a] = a - 4;
    }
    if (b + 2 < count * 4 && matches(b, b + 2)) {
      links[b + 1] = b + 4;
    }
  }
  return links;
}

export function resetBody(body: GelBody) {
  body.target = REST;
  body.pull = REST;
  body.pose.set(body.segments);
  body.speed.fill(0);
  body.revision++;
}

export function poke(body: GelBody, impulse: Point) {
  const size = body.count * 4;
  for (let i = 0; i < size; i += 2) {
    const dx = body.pose[i] - body.anchor.x;
    const dy = body.pose[i + 1] - body.anchor.y;
    const gain = 0.14 + 0.86 * Math.exp(-(dx * dx + dy * dy) / 910);
    body.speed[i] += impulse.x * gain;
    body.speed[i + 1] += impulse.y * gain;
  }
}

export function advanceBody(
  body: GelBody,
  time: number,
  elasticity: number,
  held: boolean,
) {
  const steps = Math.max(1, Math.ceil(time * 280));
  const dt = time / steps;
  const damp = held ? 20 : 19 - 8 * elasticity;
  const size = body.count * 4;
  const { pose, segments, speed, neighbors } = body;
  const coupling = 3800;
  const rates = new Float32Array(size / 2);
  const weights = new Float32Array(size / 2);
  for (let i = 0; i < size; i += 2) {
    const dx = segments[i] - body.anchor.x;
    const dy = segments[i + 1] - body.anchor.y;
    const grip = Math.exp(-(dx * dx + dy * dy) / 880);
    rates[i / 2] = (held ? 760 : 220 + elasticity * 100) * (0.54 + 0.46 * grip);
    weights[i / 2] = 0.19 + 0.81 * grip;
  }
  for (let step = 0; step < steps; step++) {
    for (let i = 0; i < size; i++) {
      const axis = i % 2;
      const vertex = i - axis;
      const weight = weights[vertex / 2];
      const target =
        segments[i] + weight * (axis ? body.target.y : body.target.x);
      const offset = pose[i] - segments[i];
      let strain = 0;
      const previous = neighbors[vertex];
      const next = neighbors[vertex + 1];
      if (previous >= 0) {
        strain += pose[previous + axis] - segments[previous + axis] - offset;
      }
      if (next >= 0) {
        strain += pose[next + axis] - segments[next + axis] - offset;
      }
      speed[i] +=
        ((target - pose[i]) * rates[vertex / 2] +
          strain * coupling -
          damp * speed[i]) *
        dt;
    }
    for (let i = 0; i < size; i++) {
      pose[i] += speed[i] * dt;
    }
  }
  let velocity = 0;
  let peakX = 0;
  let peakY = 0;
  for (let i = 0; i < size; i += 2) {
    const dx = pose[i] - segments[i];
    const dy = pose[i + 1] - segments[i + 1];
    velocity = Math.max(velocity, Math.abs(speed[i]) + Math.abs(speed[i + 1]));
    if (dx * dx + dy * dy > peakX * peakX + peakY * peakY) {
      peakX = dx;
      peakY = dy;
    }
  }
  body.revision++;
  body.pull = { x: peakX, y: peakY };
  const still = velocity < 0.25 && (held || Math.hypot(peakX, peakY) < 0.035);
  if (still && !held) {
    resetBody(body);
  }
  return !still;
}
