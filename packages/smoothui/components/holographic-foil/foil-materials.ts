export const HOLO_PRESETS = [
  "bursts",
  "stars",
  "shards",
  "cosmos",
  "rainbow",
  "swirl",
  "glitter",
  "gold",
] as const;

export type HolographicFoilPreset = (typeof HOLO_PRESETS)[number];

const tile = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${body}</svg>`,
  )}")`;

function scatter(count: number, seed: number, sharp = false) {
  let n = seed;
  const next = () => {
    n = (n * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return n / 4_294_967_296;
  };
  return Array.from({ length: count }, () => {
    const x = (next() * 128).toFixed(2);
    const y = (next() * 128).toFixed(2);
    const r = (0.32 + next() * 1.35).toFixed(2);
    const a = (0.18 + next() * 0.81).toFixed(2);
    return sharp
      ? `<rect x="${x}" y="${y}" width="${r}" height="${r}" fill="white" opacity="${a}" transform="rotate(32 ${x} ${y})"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="white" opacity="${a}"/>`;
  }).join("");
}

const star = "M0-12 2-2 10 0 2 2 0 12 -2 2 -10 0 -2-2Z";

const etch = Array.from({ length: 10 }, (_, i) => {
  const offset = i * 12.8;
  return `<path d="M-16 ${offset} Q16 ${offset - 10} 48 ${offset} T112 ${offset} T176 ${offset}"/>`;
}).join("");

const concentric = Array.from({ length: 6 }, (_, i) => {
  const r = 9 + i * 9;
  return `<circle cx="64" cy="64" r="${r}" stroke-width="${(i % 2) + 0.7}" stroke-dasharray="2 ${4 + i}" transform="rotate(${i * 13} 64 64)"/>`;
}).join("");

export const EDGE_ETCH = tile(scatter(340, 23, true));

export const FOIL_TEXTURES: Record<HolographicFoilPreset, string> = {
  bursts: tile(
    `<g stroke="white" fill="none">${concentric}</g>${scatter(46, 11)}`,
  ),
  cosmos: tile(
    `<defs><radialGradient id="n"><stop stop-color="white" stop-opacity=".85"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient></defs><ellipse cx="46" cy="53" rx="43" ry="15" transform="rotate(-32 46 53)" fill="url(#n)"/><ellipse cx="91" cy="94" rx="31" ry="11" transform="rotate(24 91 94)" fill="url(#n)"/>${scatter(120, 241)}`,
  ),
  glitter: EDGE_ETCH,
  gold: tile(
    `<g stroke="white" fill="none" stroke-width="1.15">${etch}</g>${scatter(190, 31, true)}`,
  ),
  rainbow: tile(
    '<path d="M-128 128 128-128M-96 160 160-96M-64 192 192-64M-32 224 224-32M0 256 256 0" fill="none" stroke="white" stroke-width="11"/>',
  ),
  shards: tile(
    `<g fill="white"><path opacity=".95" d="M0 0 66 8 20 52Z M71 63 128 23 128 70Z M26 72 77 103 33 128Z"/><path opacity=".46" d="M26 50 69 11 100 40Z M74 68 108 88 76 101Z M0 93 23 62 25 116Z M93 105 128 76 128 128Z"/></g>${scatter(45, 114, true)}`,
  ),
  stars: tile(
    `<g fill="white"><path d="${star}" transform="translate(30 34) scale(1.3)"/><path d="${star}" transform="translate(93 40) rotate(25)"/><path d="${star}" transform="translate(70 94) rotate(12) scale(1.6)"/><path d="${star}" transform="translate(115 111) scale(.6)"/></g>${scatter(48, 143)}`,
  ),
  swirl: tile(
    '<g fill="none" stroke="white" stroke-linecap="round"><path stroke-width="3" d="M64 65c-3-7 12-10 14 2 2 16-23 23-35 3-13-24 13-51 40-43 38 14 38 56 10 78-36 24-75 3-84-30"/><path opacity=".6" stroke-width="1.5" d="M66 70c-11 0-13-15-1-20 19-9 37 17 22 35-18 25-56 13-62-16-8-35 26-61 61-56"/></g>',
  ),
};
