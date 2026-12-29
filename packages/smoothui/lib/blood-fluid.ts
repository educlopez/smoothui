// Blood as a particle fluid on a wall, in CSS pixels. Pressure and cohesion
// follow the double density relaxation of Clavet, Beaudoin and Poulin,
// "Particle-based Viscoelastic Fluid Simulation" (2005). On top of that the
// wall holds thin blood back, lets thick blood run, and keeps a film of it.

export interface Edge {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/** What blood catches on without being told to. */
export const EDGE_SELECTOR =
  "[data-blood-edge], button, input, textarea, select, img, video, hr";

/** Stamps for blood-film, eight numbers each. */
export interface Layers {
  /** Volume that has dried in place. */
  body: number[];
  /** Streaks spread by the pointer. */
  brush: number[];
  /** Volume that still moves, for this frame only. */
  live: number[];
  /** Film left on the wall where blood has been. */
  track: number[];
}

interface Particle {
  born: number;
  /** Seconds left in the air. Airborne drops ignore the fluid. */
  flight: number;
  flightTotal: number;
  fromX: number;
  fromY: number;
  /** Drops stacked above this one, which is the weight it carries. */
  head: number;
  /** Pushed out under pressure, so the wall does not stop it at once. */
  loose: boolean;
  mass: number;
  moved: number;
  near: number;
  radius: number;
  rho: number;
  toX: number;
  toY: number;
  trackX: number;
  trackY: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

interface Tap {
  delay: number;
  loose: boolean;
  owed: number;
  radius: number;
  rate: number;
  seconds: number;
  spread: number;
  x: number;
  y: number;
}

const MAX_PARTICLES = 2600;
const REACH = 15;
const REST = 1.9;
const FALL_SPEED = 310;
const WET_SECONDS = 18;
const BRUSH = 14;
/** Length of edge that gives way at once. */
const GATE = 11;

const seeded = (seed: number) => {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
};
const ramp = (low: number, high: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43_758.5453;
  return n - Math.floor(n);
};
/** Smooth value noise: some paths down the wall are slicker than others. */
const grain = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = ramp(0, 1, x - ix);
  const fy = ramp(0, 1, y - iy);
  const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const low = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return top * (1 - fy) + low * fy;
};
/** Move stamps that have not been drawn yet. */
export const moveStamps = (stamps: number[], x: number, y: number) => {
  for (let i = 0; i < stamps.length; i += 8) {
    stamps[i] += x;
    stamps[i + 1] += y;
    stamps[i + 2] += x;
    stamps[i + 3] += y;
  }
};
const thickness = (radius: number) => Math.min(1.7, 0.35 + radius / 11);

interface FluidOptions {
  /** How hard the wall holds blood at rest. Near zero, everything runs. */
  grip?: number;
  seed?: number;
}

export const createFluid = ({ grip = 1, seed = 7 }: FluidOptions = {}) => {
  const random = seeded(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  let particles: Particle[] = [];
  let taps: Tap[] = [];
  let body: number[] = [];
  let track: number[] = [];
  let brush: number[] = [];
  let load = 0;

  let columns = 1;
  let rows = 1;
  let floor = 0;
  /** Runs come to rest around here instead of leaving the canvas. */
  let shore = Number.POSITIVE_INFINITY;
  /** Pixels of wall it takes to use up a drop. */
  let wear = 760;
  let heads = new Int32Array(1);
  let next = new Int32Array(MAX_PARTICLES);
  /** When each cell last held wet film, so the pointer can pick it up again. */
  let wetAt = new Float32Array(1).fill(-99);

  /** How far everything moved since the grid was last built. */
  let moved = { x: 0, y: 0 };

  /** Blood held on element edges, in short stretches of edge. */
  let gates = new Map<number, { held: number; open: boolean }>();

  const cellOf = (x: number, y: number) => {
    const cx = Math.min(columns - 1, Math.max(0, Math.floor(x / REACH) + 2));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(y / REACH) + 2));
    return cy * columns + cx;
  };
  /** Wet wall moves in whole cells, so its grid sits `moved` away from ours. */
  const wetCell = (x: number, y: number) => cellOf(x - moved.x, y - moved.y);
  const settleInto = (p: Particle) => {
    const r = p.radius * Math.sqrt(p.mass);
    body.push(p.x, p.y, p.x, p.y, r, r, thickness(r), p.moved);
  };
  const add = (
    x: number,
    y: number,
    radius: number,
    now: number,
    extra?: Partial<Particle>,
  ) => {
    if (particles.length >= MAX_PARTICLES) {
      const oldest = particles.shift();
      if (oldest) {
        settleInto(oldest);
      }
    }
    particles.push({
      born: now,
      flight: 0,
      flightTotal: 0,
      fromX: x,
      fromY: y,
      head: 1,
      loose: false,
      mass: 1,
      moved: now,
      near: 0,
      radius,
      rho: 0,
      toX: x,
      toY: y,
      trackX: x,
      trackY: y,
      vx: 0,
      vy: 0,
      x,
      y,
      ...extra,
    });
  };
  const fling = (
    x: number,
    y: number,
    angle: number,
    distance: number,
    radius: number,
    now: number,
  ) => {
    const seconds = 0.05 + distance / 900;
    add(x, y, radius, now, {
      flight: seconds,
      flightTotal: seconds,
      toX: x + Math.cos(angle) * distance,
      toY: y + Math.sin(angle) * distance,
    });
  };

  const open = (tap: Partial<Tap> & Pick<Tap, "x" | "y" | "rate">) => {
    taps.push({
      delay: 0,
      loose: false,
      owed: 0,
      radius: 7.5,
      seconds: 1,
      spread: 6,
      ...tap,
    });
  };

  const splat = (x: number, y: number, force: number, now: number) => {
    const core = between(17, 24) * force;
    const count = Math.round((core * core * Math.PI) / 42);
    for (let i = 0; i < count; i++) {
      fling(
        x,
        y,
        i * 2.399_96,
        core * Math.sqrt((i + 0.5) / count),
        between(6.5, 8.5),
        now,
      );
    }
    // Arms are strings of drops: thick at the core, fine at the tip.
    const lean = between(0, Math.PI * 2);
    const arms = Math.round(between(7, 11));
    for (let arm = 0; arm < arms; arm++) {
      const angle = lean + ((arm + between(-0.38, 0.38)) / arms) * Math.PI * 2;
      const favoured = 0.5 + 0.5 * Math.cos(angle - lean);
      const length = core * between(0.5, 1 + favoured * 1.5);
      for (let out = 0; out < length; out += 4) {
        const left = 1 - out / length;
        fling(x, y, angle, core * 0.9 + out, 2.4 + left * 5, now);
      }
    }
    // The slickest spots under the core leak first.
    const spots = Array.from({ length: 9 }, (_, i) => x + (i / 4 - 1) * core)
      .sort((a, b) => grain(b / 19, y / 260) - grain(a / 19, y / 260))
      .slice(0, Math.round(between(1, 2.6)));
    for (const spot of spots) {
      open({
        delay: between(0.1, 0.5),
        loose: true,
        rate: between(20, 40) * force,
        seconds: between(0.4, 0.9),
        spread: 4,
        x: spot,
        y: y + core * 0.6,
      });
    }
    const spray = Math.round(between(16, 28) * Math.min(1.5, force));
    for (let i = 0; i < spray; i++) {
      const angle =
        random() < 0.6
          ? lean + (random() + random() - 1) * 1.3
          : between(0, Math.PI * 2);
      const size = random() ** 3;
      const distance = core * between(1.8, 6.5);
      const radius = (3 + size * 4.2) * Math.sqrt(force);
      fling(x, y, angle, distance, radius, now);
      if (size > 0.45) {
        // Big drops carry enough blood to run a little.
        for (let extra = 0; extra < 4; extra++) {
          fling(
            x + between(-4, 4),
            y + between(-4, 4),
            angle,
            distance,
            radius,
            now,
          );
        }
      }
    }
  };

  const index = () => {
    heads.fill(-1);
    for (let i = 0; i < particles.length; i++) {
      const cell = cellOf(particles[i].x, particles[i].y);
      next[i] = heads[cell];
      heads[cell] = i;
    }
  };
  /** Calls back with each neighbour in reach and its closeness, 0 to 1. */
  const around = (
    i: number,
    visit: (other: Particle, q: number, dx: number, dy: number) => void,
  ) => {
    const p = particles[i];
    const cell = cellOf(p.x, p.y);
    for (let row = -1; row <= 1; row++) {
      for (let column = -1; column <= 1; column++) {
        let j = heads[cell + row * columns + column] ?? -1;
        while (j >= 0) {
          const other = particles[j];
          if (j !== i && other.flight <= 0) {
            const dx = other.x - p.x;
            const dy = other.y - p.y;
            const squared = dx * dx + dy * dy;
            if (squared < REACH * REACH) {
              visit(other, 1 - Math.sqrt(squared) / REACH, dx, dy);
            }
          }
          j = next[j];
        }
      }
    }
  };

  /** Fresh film nearby, 0 to 1. Blood runs fast where blood has already run. */
  const wetness = (x: number, y: number, now: number) =>
    1 - ramp(3, 9, now - wetAt[wetCell(x, y)]);

  const gateKey = (level: number, x: number) =>
    Math.round(level) * 4096 + Math.floor(x / GATE);
  /** The edge a particle is caught on, if any. */
  const caughtOn = (p: Particle, edges: Edge[]) => {
    for (const { bottom, left, right, top } of edges) {
      if (p.x < left || p.x > right) {
        continue;
      }
      if (top > 8 && p.y > top - 13 && p.y < top + 2) {
        return top;
      }
      if (p.y > bottom - 9 && p.y < bottom + 2) {
        return bottom;
      }
    }
    return null;
  };
  /**
   * An element is a thin step on the wall. Blood stops on it, spreads along
   * it and piles up, until one stretch holds too much and gives way. That
   * stretch then stays open until it has drained.
   */
  const watchEdges = (edges: Edge[]) => {
    for (const gate of gates.values()) {
      gate.held = 0;
    }
    for (const p of particles) {
      const level = p.flight > 0 ? null : caughtOn(p, edges);
      if (level === null) {
        continue;
      }
      const key = gateKey(level, p.x);
      const gate = gates.get(key);
      if (gate) {
        gate.held += p.mass;
      } else {
        gates.set(key, { held: p.mass, open: false });
      }
    }
    for (const [key, gate] of gates) {
      const held =
        gate.held +
        (gates.get(key - 1)?.held ?? 0) +
        (gates.get(key + 1)?.held ?? 0);
      const beside = gates.get(key - 1)?.open || gates.get(key + 1)?.open;
      if (!(gate.open || beside) && held > 14) {
        gate.open = true;
      } else if (gate.open && held < 2.5) {
        gate.open = false;
      }
    }
  };
  /** How a particle on an edge may move: down when open, else along it. */
  const passage = (p: Particle, edges: Edge[]) => {
    const level = caughtOn(p, edges);
    if (level === null) {
      return { along: 0, free: 1 };
    }
    const key = gateKey(level, p.x);
    if (gates.get(key)?.open) {
      return { along: 0, free: 0.42 };
    }
    for (let step = 1; step <= 4; step++) {
      if (gates.get(key - step)?.open) {
        return { along: -70 / step, free: 0 };
      }
      if (gates.get(key + step)?.open) {
        return { along: 70 / step, free: 0 };
      }
    }
    return { along: 0, free: 0 };
  };

  const land = (p: Particle, dt: number) => {
    p.flight -= dt;
    const t = 1 - Math.max(0, p.flight) / p.flightTotal;
    const eased = 1 - (1 - t) ** 2;
    p.x = p.fromX + (p.toX - p.fromX) * eased;
    p.y = p.fromY + (p.toY - p.fromY) * eased;
    if (p.flight > 0) {
      return true;
    }
    p.trackX = p.x;
    p.trackY = p.y;
    if (p.radius >= 4) {
      return true;
    }
    // Fine spray sticks where it hits, stretched along its path.
    const distance = Math.hypot(p.toX - p.fromX, p.toY - p.fromY) || 1;
    const stretch = (p.radius * Math.min(2.4, distance / 60)) / distance;
    body.push(
      p.x - (p.toX - p.fromX) * stretch,
      p.y - (p.toY - p.fromY) * stretch,
      p.x,
      p.y,
      p.radius * 0.5,
      p.radius,
      thickness(p.radius),
      p.moved,
    );
    return false;
  };

  const flow = (dt: number, now: number, edges: Edge[]) => {
    index();
    watchEdges(edges);
    const { length } = particles;
    for (let i = 0; i < length; i++) {
      const p = particles[i];
      if (p.flight > 0) {
        continue;
      }
      let rho = 0;
      let near = 0;
      let driftX = 0;
      let driftY = 0;
      let weight = 0;
      let above = 0;
      around(i, (other, q, _dx, dy) => {
        if (dy < -3) {
          above = Math.max(above, other.head);
        }
        rho += q * q;
        near += q * q * q;
        driftX += other.vx * q;
        driftY += other.vy * q;
        weight += q;
      });
      p.rho = rho;
      p.head = Math.min(30, 1 + above * 0.96);
      p.near = near;
      // The wall grips blood at rest harder than blood on the move, and some
      // paths are slicker. So a pool stays put and lets go in narrow runs.
      const gx = p.x / 19;
      const gy = p.y / 260;
      const slick = grain(gx, gy);
      const sliding = ramp(8, 40, p.vy);
      const hold =
        0.68 * (p.loose ? 0.6 : 1) * grip -
        Math.max(sliding * 0.36, ramp(6, 18, p.head) * 0.1);
      // A tip on dry wall drags and fattens. What follows runs down the wet
      // path, catches up and pushes it on, so runs advance in surges.
      const ahead = wetness(p.x, p.y + REACH, now);
      const slip = 0.34 + 0.5 * ramp(3, 11, p.head) + 0.5 * ahead;
      const { along, free } = passage(p, edges);
      const speed =
        free *
        slip *
        FALL_SPEED *
        ramp(0.2, 2, rho) *
        (0.012 + 1.15 * ramp(hold - ahead * 0.06, hold + 0.26, slick)) *
        p.mass *
        Math.exp(-(now - p.born) / 8) *
        (1 - ramp(12, 24, now - p.born)) *
        (1 - ramp(-46, 0, p.y - shore + grain(p.x / 19, 7) * 52));
      const goal = { x: along, y: speed < 4 ? 0 : speed };
      if (speed >= 4) {
        const lean = grain(gx + 0.3, gy) - grain(gx - 0.3, gy);
        // Wet wall pulls. Two runs side by side end up as one.
        const draw =
          wetness(p.x + REACH, p.y + REACH, now) -
          wetness(p.x - REACH, p.y + REACH, now);
        goal.x += (lean * 0.75 + draw * 0.3) * speed;
      }
      // Slow to get going, quick to stop, like something with weight.
      const follow = Math.min(1, dt * (goal.y > p.vy ? 5 : 11));
      const side = Math.min(1, dt * 7);
      p.vx += (goal.x * ramp(0.1, 0.5, rho) - p.vx) * side;
      p.vy += (goal.y - p.vy) * follow;
      if (weight > 0.2 && speed >= 4) {
        p.vx += (driftX / weight - p.vx) * 0.22;
        p.vy += (driftY / weight - p.vy) * 0.22;
      }
    }
    for (const p of particles) {
      if (p.flight <= 0) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    index();
    for (let i = 0; i < length; i++) {
      const p = particles[i];
      if (p.flight > 0) {
        continue;
      }
      // Clotting: old blood stops giving way, so everything comes to rest.
      const fresh = 1 - ramp(9, 20, now - p.born);
      if (fresh === 0) {
        continue;
      }
      const pressure = (p.rho - REST) * 0.32 * fresh;
      const close = p.near * 0.85 * fresh;
      let shiftX = 0;
      let shiftY = 0;
      around(i, (other, q, dx, dy) => {
        const distance = (1 - q) * REACH || 0.01;
        const push = Math.min(
          1.2,
          Math.max(-0.4, pressure * q + close * q * q),
        );
        const ux = (dx / distance) * push * 0.5;
        const uy = (dy / distance) * push * 0.5;
        other.x += ux;
        other.y += uy;
        shiftX -= ux;
        shiftY -= uy;
      });
      p.x += shiftX;
      p.y += shiftY;
    }
  };

  const leaveTrack = (p: Particle, now: number) => {
    const distance = Math.hypot(p.x - p.trackX, p.y - p.trackY);
    if (distance < 2.5) {
      return;
    }
    const r = p.radius * (0.42 + 0.46 * p.mass);
    track.push(p.trackX, p.trackY, p.x, p.y, r, r, p.mass, now);
    // The wall keeps some of it, so every run ends. Wet wall takes less.
    const dry = 1 - 0.6 * wetness(p.x, p.y, now);
    p.mass = Math.max(0.24, p.mass - (distance / wear) * dry * 1.3);
    wetAt[wetCell(p.x, p.y)] = now;
    p.trackX = p.x;
    p.trackY = p.y;
    p.moved = now;
  };

  return {
    between,
    /** One moment of a wound held open. */
    bleed(x: number, y: number, dt: number, now: number) {
      const count = Math.floor(dt * 130 + random());
      for (let i = 0; i < count; i++) {
        const angle = between(0, Math.PI * 2);
        const away = Math.sqrt(random()) * 9;
        add(
          x + Math.cos(angle) * away,
          y + Math.sin(angle) * away,
          between(6.5, 8.5),
          now,
        );
      }
    },
    clear() {
      particles = [];
      taps = [];
      body = [];
      track = [];
      brush = [];
      load = 0;
      wetAt.fill(-99);
      moved = { x: 0, y: 0 };
      gates = new Map();
    },
    get idle() {
      return particles.length === 0 && taps.length === 0;
    },
    open,
    /** Uneven sources along the top edge, from one x to another. */
    pour(left: number, right: number, amount: number, now: number) {
      const width = right - left;
      body.push(left - 20, -5, right + 20, -5, 10, 10, 1, now);
      const count = Math.max(1, Math.round((width / 78) * amount));
      for (let i = 0; i < count; i++) {
        const heavy = random() < 0.4;
        open({
          delay: between(0, 2.4),
          rate: heavy ? between(70, 130) : between(18, 50),
          seconds: heavy ? between(1.2, 2.8) : between(0.5, 1.6),
          spread: heavy ? between(14, 40) : between(4, 14),
          x: left + ((i + random()) / count) * width,
          y: -3,
        });
      }
    },
    resize(width: number, height: number, bank = Number.POSITIVE_INFINITY) {
      shore = bank;
      wear = Number.isFinite(bank) ? Math.max(120, height * 1.1) : 760;
      const old = { columns, rows, wetAt };
      columns = Math.ceil(width / REACH) + 5;
      rows = Math.ceil(height / REACH) + 5;
      floor = height + 40;
      heads = new Int32Array(columns * rows);
      next = new Int32Array(MAX_PARTICLES + 1);
      wetAt = new Float32Array(columns * rows).fill(-99);
      // Paths that are still wet stay fast, wherever they are now.
      const across = Math.round(moved.x / REACH);
      const down = Math.round(moved.y / REACH);
      // Keep what is left of a cell, so small steps still add up.
      moved = { x: moved.x - across * REACH, y: moved.y - down * REACH };
      for (let row = 0; row < old.rows; row++) {
        for (let column = 0; column < old.columns; column++) {
          const x = column + across;
          const y = row + down;
          if (x >= 0 && x < columns && y >= 0 && y < rows) {
            wetAt[y * columns + x] = old.wetAt[row * old.columns + column];
          }
        }
      }
    },
    /**
     * Drag the pointer along a segment. It nudges the blood it touches, loads
     * up like a dry brush, and spreads that load until it runs out.
     */
    spread(
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      now: number,
    ) {
      const dx = toX - fromX;
      const dy = toY - fromY;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.5) {
        return;
      }
      let touched = 0;
      for (const p of particles) {
        if (p.flight > 0) {
          continue;
        }
        const along =
          ((p.x - fromX) * dx + (p.y - fromY) * dy) / (distance * distance);
        const k = Math.min(1, Math.max(0, along));
        const away = Math.hypot(p.x - fromX - dx * k, p.y - fromY - dy * k);
        const hold = 1 - ramp(BRUSH * 0.4, BRUSH, away);
        if (hold > 0) {
          touched += hold;
          const carry = hold * 0.3 * Math.min(1, 16 / distance);
          p.x += dx * carry;
          p.y += dy * carry;
          // It keeps some of the push and coasts after the pointer has gone.
          p.vx += Math.max(-260, Math.min(260, dx * 14)) * hold * 0.4;
          p.vy += Math.max(-260, Math.min(260, dy * 14)) * hold * 0.4;
          p.mass = Math.max(0.24, p.mass - hold * 0.05);
        }
      }
      if (now - wetAt[wetCell(fromX, fromY)] < 5) {
        touched += 0.2;
      }
      load = Math.min(1, load + touched * 0.085);
      if (load > 0.06) {
        const after = load * Math.exp(-distance / 105);
        const wide = BRUSH * (0.55 + 0.45 * load);
        const tone = (load + after) / 2;
        brush.push(fromX, fromY, toX, toY, wide, wide, tone, now);
        load = after;
      }
    },
    /** How easily blood runs from here, 0 to 1. */
    slick: (x: number, y: number) => grain(x / 19, y / 260),
    splat,
    /** Move everything, before a `resize` that changes the canvas around it. */
    shift(x: number, y: number) {
      moved = { x: moved.x + x, y: moved.y + y };
      for (const stamps of [body, brush, track]) {
        moveStamps(stamps, x, y);
      }
      for (const p of particles) {
        p.x += x;
        p.fromX += x;
        p.toX += x;
        p.trackX += x;
        p.y += y;
        p.fromY += y;
        p.toY += y;
        p.trackY += y;
      }
      for (const tap of taps) {
        tap.x += x;
        tap.y += y;
      }
    },
    /** Fine drops thrown down and out. Too small to run, so none break loose. */
    spray(x: number, y: number, reach: number, count: number, now: number) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * between(0.08, 0.92);
        fling(x, y, angle, reach * between(0.35, 1), 3.1 + random() * 0.8, now);
      }
    },
    step(dt: number, now: number, edges: Edge[], wet = WET_SECONDS) {
      const running = taps;
      taps = [];
      for (const tap of running) {
        if (tap.delay > 0) {
          tap.delay -= dt;
          taps.push(tap);
          continue;
        }
        // Each source swells and fades instead of switching on and off.
        tap.owed += tap.rate * dt;
        while (tap.owed > 1) {
          tap.owed -= 1;
          add(
            tap.x + (random() + random() - 1) * tap.spread,
            tap.y + between(-2, 2),
            tap.radius * between(0.88, 1.12),
            now,
            { loose: tap.loose },
          );
        }
        tap.seconds -= dt;
        if (tap.seconds > 0) {
          taps.push(tap);
        }
      }
      const live: number[] = [];
      particles = particles.filter((p) => {
        if (p.flight > 0 && !land(p, dt)) {
          return false;
        }
        if (p.y > floor) {
          return false;
        }
        // The tip of a short run keeps one bead; the wall soaks up the rest.
        if (p.rho > 0.55 && p.y > shore - 58 - grain(p.x / 19, 7) * 52) {
          return false;
        }
        if (now - p.moved > wet) {
          settleInto(p);
          return false;
        }
        return true;
      });
      flow(dt, now, edges);
      for (const p of particles) {
        if (p.flight <= 0) {
          leaveTrack(p, now);
        }
        const r = p.radius * Math.sqrt(p.mass);
        live.push(
          p.x - p.vx * 0.02,
          p.y - p.vy * 0.02,
          p.x,
          p.y,
          r * 0.92,
          r,
          thickness(r),
          p.moved,
        );
      }
      const layers: Layers = { body, brush, live, track };
      body = [];
      brush = [];
      track = [];
      return layers;
    },
    /** Dry everything where it is. */
    stop() {
      for (const p of particles) {
        settleInto(p);
      }
      particles = [];
      taps = [];
      const layers: Layers = { body, brush, live: [], track };
      body = [];
      brush = [];
      track = [];
      return layers;
    },
  };
};
