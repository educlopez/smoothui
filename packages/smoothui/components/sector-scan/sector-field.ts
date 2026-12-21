export const sectorTokens = {
  amber: "--color-amber",
  blue: "--color-blue",
  green: "--color-green",
  pink: "--color-brand",
  rose: "--color-brand-secondary",
  slate: "--color-smooth-600",
} as const;

export interface Sector {
  clearable?: boolean;
  id: string;
  label: string;
  size: number;
  tone: keyof typeof sectorTokens;
}

export type ScanPhase = "ready" | "scanning" | "clearing";

export const sectorSize = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0;

export function sectorAt(
  items: readonly Sector[],
  capacity: number,
  position: number,
) {
  const total = items.reduce((sum, item) => sum + sectorSize(item.size), 0);
  const offset = position * Math.max(1, capacity, total);
  let start = 0;
  for (const item of items) {
    const end = start + sectorSize(item.size);
    if (offset >= start && offset < end) {
      return item.id;
    }
    start = end;
  }
}

const seeded = (n: number) => {
  const x = Math.sin(n * 78.233) * 43_758.5453;
  return x - Math.floor(x);
};

interface Frame {
  capacity: number;
  colors: Record<Sector["tone"], string>;
  focus?: string;
  height: number;
  hoverWave: number;
  ink: string;
  items: readonly Sector[];
  phase: ScanPhase;
  progress: number;
  width: number;
}

function paintIdleCells(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ink: string,
) {
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.1;
  for (let x = 2; x < width; x += 6) {
    for (let y = 2; y < height; y += 6) {
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function paintHead(
  ctx: CanvasRenderingContext2D,
  head: number,
  height: number,
  ink: string,
) {
  const glow = ctx.createLinearGradient(Math.max(0, head - 38), 0, head, 0);
  glow.addColorStop(0, "transparent");
  glow.addColorStop(1, ink);
  ctx.fillStyle = glow;
  ctx.globalAlpha = 0.48;
  ctx.fillRect(Math.max(0, head - 38), 0, Math.min(38, head), height);
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(head - 1.2, 0, 1.2, height);
}

interface Cells {
  breaking: boolean;
  end: number;
  head: number;
  height: number;
  highlight: number;
  hoverWave: number;
  index: number;
  length: number;
  progress: number;
  scanning: boolean;
  start: number;
  targeted: boolean;
}

function paintCells(ctx: CanvasRenderingContext2D, cell: Cells) {
  const {
    start,
    end,
    length,
    height,
    index,
    head,
    progress,
    hoverWave,
    highlight,
    scanning,
    breaking,
    targeted,
  } = cell;
  for (let x = start + 2; x < end; x += 4) {
    const edge = scanning ? Math.max(0, 1 - (head - x) / 28) : 0;
    const local = (x - start) / Math.max(1, length);
    const shimmer = targeted
      ? Math.max(0, Math.sin(local * 8 + hoverWave)) * 0.35
      : 0;
    for (let y = 3; y < height; y += 4) {
      const seed = index * 1901 + Math.round((x - start) / 4) * 31 + y;
      const random = seeded(seed);
      const depth = progress * 1.18 - (1 - local) * 0.68 - random * 0.27;
      const age = breaking ? Math.max(0, depth * 2.55) : 0;
      if (age >= 1) {
        continue;
      }
      ctx.globalAlpha =
        (0.25 + random * 0.55 + edge * 0.25 + shimmer) * highlight * (1 - age);
      const driftX = age * (0.12 + seeded(seed + 12) * 0.88) * 34;
      const driftY = age * (9 + seeded(seed + 3) * 39);
      const size = breaking ? 2.3 * (1 - age * 0.65) : 1.65 + edge + shimmer;
      ctx.fillRect(x + driftX, y - driftY, size, size);
    }
  }
}

export function paintSectors(ctx: CanvasRenderingContext2D, frame: Frame) {
  const {
    width,
    height,
    capacity,
    items,
    phase,
    progress,
    colors,
    focus,
    hoverWave,
    ink,
  } = frame;
  const total = items.reduce((sum, item) => sum + sectorSize(item.size), 0);
  const ratio = width / Math.max(1, capacity, total);
  const head = total * ratio * progress;
  const clearing = phase === "clearing";
  const scanning = phase === "scanning";
  paintIdleCells(ctx, width, height, ink);

  let from = 0;
  let compact = 0;
  for (const [index, item] of items.entries()) {
    const length = sectorSize(item.size) * ratio;
    const breaking = clearing && item.clearable === true;
    const start = breaking ? from : compact;
    from += length;
    compact += breaking ? length * (1 - progress) : length;
    const end = scanning ? Math.min(start + length, head) : start + length;
    if (end <= start) {
      continue;
    }
    const color = colors[item.tone] || ink;
    const targeted = focus === item.id;
    const highlight = focus === undefined || targeted ? 1 : 0.26;
    ctx.fillStyle = color;
    if (!breaking) {
      ctx.globalAlpha = (targeted ? 0.3 : 0.17) * highlight;
      ctx.fillRect(start, 0, Math.max(0, end - start - 1), height);
      ctx.globalAlpha = 0.52 * highlight;
      ctx.fillRect(start, 0, 1, height);
      if (targeted) {
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = color;
        ctx.strokeRect(
          start + 0.5,
          0.5,
          Math.max(0, end - start - 2),
          height - 1,
        );
      }
    }
    paintCells(ctx, {
      breaking,
      end,
      head,
      height,
      highlight,
      hoverWave,
      index,
      length,
      progress,
      scanning,
      start,
      targeted,
    });
  }
  if (scanning && head > 0) {
    paintHead(ctx, head, height, ink);
  }
  ctx.globalAlpha = 1;
}
