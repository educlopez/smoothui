export type AgentCharacterBody =
  | "pebble"
  | "burst"
  | "egg"
  | "orb"
  | "cushion"
  | "bean"
  | "pear"
  | "gumdrop"
  | "wobble"
  | "onigiri"
  | "capsule"
  | "cookie"
  | "smoothui";

export type AgentCharacterPalette =
  | "coral"
  | "lime"
  | "ocean"
  | "violet"
  | "sun"
  | "mint"
  | "ember"
  | "ice"
  | "indigo"
  | "peach"
  | "smoothui";

export type AgentCharacterAccessory =
  | "none"
  | "scarf"
  | "wings"
  | "party-hat"
  | "bow-tie"
  | "horns"
  | "halo";

export interface AgentCharacterConfig {
  accessory: AgentCharacterAccessory;
  body: AgentCharacterBody;
  palette: AgentCharacterPalette;
}

/** Four tones of one material: top, middle, bottom and lit rim. */
export type Tones = readonly [string, string, string, string];
export type Box = readonly [number, number, number, number];

interface Palette {
  eye: string;
  tones: Tones;
  /** Palette used by the accessory, chosen to contrast with the body. */
  trim: Tones;
}

export interface BodyShape {
  box: Box;
  d: string;
  /** Offset of the face from its base position. */
  face: readonly [number, number];
  /** Half width at a given height. */
  halfAt: (y: number) => number;
  /** Highest edge near a given x. */
  topAt: (x: number) => number;
}

const ORANGE: Tones = ["#e8341c", "#ff6a1f", "#ffa02e", "#ffd98a"];
const AQUA: Tones = ["#1fb4e8", "#58dcf0", "#b4fbe6", "#f2ffff"];
const GOLD: Tones = ["#ff9d0a", "#ffc21f", "#ffe95c", "#fff8c9"];
const GRAPE: Tones = ["#5a1fd6", "#a03cf2", "#ff7fd0", "#ffe0f6"];
const BERRY: Tones = ["#d3145f", "#ff3f86", "#ff9cc0", "#ffe3ee"];

export const PALETTES: Record<AgentCharacterPalette, Palette> = {
  coral: {
    eye: "#fffaf0",
    tones: ["#f0286e", "#ff5a4d", "#ffb04a", "#ffe0b8"],
    trim: AQUA,
  },
  ember: {
    eye: "#fff8ee",
    tones: ["#c4121f", "#f5411c", "#ff9a2b", "#ffdf9e"],
    trim: GOLD,
  },
  ice: {
    eye: "#12264f",
    tones: ["#6f9cf5", "#9ccbff", "#d9f1ff", "#ffffff"],
    trim: BERRY,
  },
  indigo: {
    eye: "#ffffff",
    tones: ["#1b1a7a", "#3f35d8", "#8f86ff", "#dcd9ff"],
    trim: GOLD,
  },
  lime: {
    eye: "#07301f",
    tones: ["#0a9c6c", "#2fcf5a", "#c8f23c", "#f1ffc0"],
    trim: BERRY,
  },
  mint: {
    eye: "#043330",
    tones: ["#0c9a94", "#27d0b4", "#a5f7cf", "#eafff4"],
    trim: ORANGE,
  },
  ocean: {
    eye: "#ffffff",
    tones: ["#2536e0", "#2f7cf8", "#5fd8ff", "#d6f7ff"],
    trim: ORANGE,
  },
  peach: {
    eye: "#4a1420",
    tones: ["#ff8a70", "#ffb08f", "#ffdcb8", "#fff6e6"],
    trim: GRAPE,
  },
  smoothui: {
    eye: "#ffffff",
    tones: ["#ee1f8d", "#ff4fa7", "#ff86c5", "#ffcbe6"],
    trim: ["#ff5cb0", "#ff8cc8", "#ffbcdf", "#ffe0f0"],
  },
  sun: {
    eye: "#4a2100",
    tones: ["#ff9d0a", "#ffc21f", "#fff05c", "#fffbd0"],
    trim: GRAPE,
  },
  violet: {
    eye: "#fffaff",
    tones: ["#5a1fd6", "#a03cf2", "#ff7fd0", "#ffe0f6"],
    trim: AQUA,
  },
};

type Point = readonly [number, number];

const TAU = Math.PI * 2;
const STEPS = 112;
const CENTER = 100;

const trace = (at: (angle: number) => Point): Point[] =>
  Array.from({ length: STEPS }, (_, index) => at((index / STEPS) * TAU));

/** Superellipse; `taper` widens the base and narrows the top. */
const blob = (
  halfWidth: number,
  halfHeight: number,
  power: number,
  taper: number,
  centerY: number,
) =>
  trace((angle) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = Math.sign(cos) * Math.abs(cos) ** (2 / power);
    const y = Math.sign(sin) * Math.abs(sin) ** (2 / power);
    return [CENTER + halfWidth * x * (1 + taper * y), centerY + halfHeight * y];
  });

const radial = (centerY: number, radiusAt: (angle: number) => number) =>
  trace((angle) => {
    const radius = radiusAt(angle);
    return [
      CENTER + radius * Math.cos(angle),
      centerY + radius * Math.sin(angle),
    ];
  });

/** Server and browser disagree in the last digits of trigonometry; rounding keeps hydration stable. */
export const round = (value: number) => Math.round(value * 100) / 100;

const middle = (from: Point, to: Point) =>
  `${((from[0] + to[0]) / 2).toFixed(2)} ${((from[1] + to[1]) / 2).toFixed(2)}`;

const toPath = (points: Point[]) => {
  let path = `M${middle(points.at(-1) ?? points[0], points[0])}`;
  for (const [index, point] of points.entries()) {
    const next = points[(index + 1) % points.length];
    path += `Q${point[0].toFixed(2)} ${point[1].toFixed(2)} ${middle(point, next)}`;
  }
  return `${path}Z`;
};

const shape = (points: Point[], face: readonly [number, number]): BodyShape => {
  const xs = points.map(([x]) => round(x));
  const ys = points.map(([, y]) => round(y));
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return {
    box: [
      left,
      top,
      round(Math.max(...xs) - left),
      round(Math.max(...ys) - top),
    ],
    d: toPath(points),
    face,
    halfAt: (height) =>
      round(
        Math.max(
          ...points
            .filter(([, y]) => Math.abs(y - height) < 6)
            .map(([x]) => Math.abs(x - CENTER)),
        ),
      ),
    topAt: (column) =>
      round(
        Math.min(
          ...points.filter(([x]) => Math.abs(x - column) < 6).map(([, y]) => y),
        ),
      ),
  };
};

/** Outline of the SmoothUI cup, at the proportions of the logo. */
const CUP: BodyShape = {
  box: [44, 35, 112, 133],
  d: "M50 78C54 52 75 35 100 35C125 35 146 52 150 78C154 78.5 156 81 156 85L156 91C156 96 153 98.5 149 98.5C146 98.5 144.8 99.5 144.5 102L137.5 154C136 164 118 168 100 168C82 168 64 164 62.5 154L55.5 102C55.2 99.5 54 98.5 51 98.5C47 98.5 44 96 44 91L44 85C44 81 46 78.5 50 78Z",
  face: [0, 0],
  halfAt: () => 44,
  topAt: () => 35,
};

export const BODIES: Record<AgentCharacterBody, BodyShape> = {
  bean: shape(
    trace((angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dip = sin < 0 ? 13 * sin * sin * Math.exp(-((cos * 2.2) ** 2)) : 0;
      return [CENTER + 65 * cos, 110 + 58 * sin + dip];
    }),
    [2, 10],
  ),
  burst: shape(
    radial(
      99,
      (angle) => 55 + 18.5 * ((1 + Math.cos(8 * (angle + Math.PI / 8))) / 2),
    ),
    [0, 6],
  ),
  capsule: shape(blob(46, 62, 3, 0.02, 106), [0, -4]),
  cookie: shape(
    radial(107, (angle) => 58 + 2.8 * Math.cos(12 * angle)),
    [0, 8],
  ),
  cushion: shape(blob(59, 57, 4, 0.02, 111), [2, 8]),
  egg: shape(blob(56, 66, 2.25, 0.13, 102), [0, -12]),
  gumdrop: shape(blob(58, 60, 2.9, 0.2, 108), [0, 4]),
  onigiri: shape(
    radial(112, (angle) => 57 + 7 * Math.cos(3 * (angle + Math.PI / 2))),
    [0, 12],
  ),
  orb: shape(blob(58, 59, 2.1, 0.03, 109), [2, 6]),
  pear: shape(blob(53, 63, 2.1, 0.3, 105), [0, 4]),
  pebble: shape(blob(67, 60, 2.35, 0.09, 107), [2, 6]),
  smoothui: CUP,
  wobble: shape(
    radial(
      108,
      (angle) =>
        58 + 4 * Math.cos(3 * angle + 0.6) + 4 * Math.cos(2 * angle - 1),
    ),
    [0, 6],
  ),
};

/** Bodies a name can land on. The SmoothUI cup is reserved. */
export const AGENT_CHARACTER_BODIES = [
  "pebble",
  "burst",
  "egg",
  "orb",
  "cushion",
  "bean",
  "pear",
  "gumdrop",
  "wobble",
  "onigiri",
  "capsule",
  "cookie",
] as const satisfies readonly AgentCharacterBody[];

export const AGENT_CHARACTER_PALETTES = [
  "coral",
  "lime",
  "ocean",
  "violet",
  "sun",
  "mint",
  "ember",
  "ice",
  "indigo",
  "peach",
] as const satisfies readonly AgentCharacterPalette[];

export const AGENT_CHARACTER_ACCESSORIES = [
  "none",
  "scarf",
  "wings",
  "party-hat",
  "bow-tie",
  "horns",
  "halo",
] as const satisfies readonly AgentCharacterAccessory[];

const HASH_BASE = 131;
const HASH_PRIME = 1_000_000_007;
const MIX = 48_271;
const MIX_PRIME = 2_147_483_647;
const RESERVED_SEED = "smoothui";

const normalize = (seed: string) => seed.trim().toLowerCase();

/** Stable positive integer for a name; case and outer spaces do not matter. */
export const hashSeed = (seed: string) => {
  let hash = 7;
  for (const character of normalize(seed)) {
    hash = (hash * HASH_BASE + (character.codePointAt(0) ?? 0)) % HASH_PRIME;
  }
  return (hash * MIX) % MIX_PRIME;
};

/** The character a name always gets. */
export const getAgentCharacter = (seed: string): AgentCharacterConfig => {
  if (normalize(seed) === RESERVED_SEED) {
    return { accessory: "none", body: "smoothui", palette: "smoothui" };
  }
  const hash = hashSeed(seed);
  const bodies = AGENT_CHARACTER_BODIES.length;
  const palettes = AGENT_CHARACTER_PALETTES.length;
  return {
    accessory:
      AGENT_CHARACTER_ACCESSORIES[
        Math.floor(hash / (bodies * palettes)) %
          AGENT_CHARACTER_ACCESSORIES.length
      ],
    body: AGENT_CHARACTER_BODIES[hash % bodies],
    palette: AGENT_CHARACTER_PALETTES[Math.floor(hash / bodies) % palettes],
  };
};
