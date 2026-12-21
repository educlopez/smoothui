const DISSOLVE_MS = 1290;
const FRACTION_X = 0.52;
const FRACTION_Y = 0.48;

const jitter = (n: number) => {
  const x = Math.sin(n * 78.17) * 43_758.5453;
  return x - Math.floor(x);
};

function coveredImage(image: HTMLImageElement, width: number, height: number) {
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const context = source.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return null;
  }
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  try {
    return { data: context.getImageData(0, 0, width, height).data, source };
  } catch {
    // External images still fade out if the browser does not allow sampling.
    return null;
  }
}

interface Grain {
  color: string;
  life: number;
  phase: number;
  release: number;
  size: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

function sample(data: Uint8ClampedArray, width: number, height: number) {
  const grains: Grain[] = [];
  const step = Math.max(2, Math.round(Math.sqrt((width * height) / 15_000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const n = y * width + x;
      const random = jitter(n + 11);
      const release = (FRACTION_X * x) / width + (FRACTION_Y * y) / height;
      grains.push({
        color: `rgb(${data[i]} ${data[i + 1]} ${data[i + 2]})`,
        life: 0.4 + jitter(n + 8) * 0.29,
        phase: random * 6.28,
        release: release + (random - 0.5) * 0.12,
        size: step * (0.32 + random * 0.68),
        vx: -5 - jitter(n + 7) * width * 0.15,
        vy: -9 - random * height * 0.15,
        x,
        y,
      });
    }
  }
  return grains;
}

/** Start a sampled, diagonal release; return undefined if pixel sampling is unavailable. */
export function releaseDust(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  complete: () => void,
) {
  if (!(image.naturalWidth && image.naturalHeight)) {
    return;
  }
  const width = image.clientWidth;
  const height = image.clientHeight;
  if (!(width && height)) {
    return;
  }
  const snapshot = coveredImage(image, width, height);
  const context = canvas.getContext("2d");
  if (!(snapshot && context)) {
    return;
  }
  const grains = sample(snapshot.data, width, height);
  const x0 = width * 0.25;
  const y0 = height * 0.25;
  const w = width * 1.5;
  const h = height * 1.5;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  const radius =
    Number.parseFloat(getComputedStyle(image).borderTopLeftRadius) || 0;
  let request = 0;

  const draw = (progress: number) => {
    const cut = progress * 1.73;
    context.clearRect(0, 0, w, h);
    context.globalAlpha = 1;
    if (cut < 1) {
      context.save();
      context.beginPath();
      context.roundRect(x0, y0, width, height, radius);
      context.clip();
      const cutX = (v: number) =>
        x0 + width * ((cut - FRACTION_Y * v) / FRACTION_X);
      context.beginPath();
      context.moveTo(cutX(-2), y0 - height * 2);
      context.lineTo(x0 + width * 4, y0 - height * 2);
      context.lineTo(x0 + width * 4, y0 + height * 3);
      context.lineTo(cutX(3), y0 + height * 3);
      const roughness = Math.min(1, cut * 8) * Math.min(13, width * 0.052);
      for (let row = 33; row >= -1; row -= 1) {
        const v = row / 32;
        const tooth = (jitter(row + 27) - 0.5) * roughness;
        context.lineTo(cutX(v) + tooth, y0 + height * v);
      }
      context.closePath();
      context.clip();
      context.drawImage(snapshot.source, x0, y0);
      context.restore();
    }
    for (const grain of grains) {
      const age = cut - grain.release;
      if (age <= 0 || age >= grain.life) {
        continue;
      }
      const decay = age / grain.life;
      const drift = decay ** 1.35;
      const curl = Math.sin(decay * 4 + grain.phase) * decay * 12;
      context.globalAlpha = (1 - decay) ** 1.8;
      context.fillStyle = grain.color;
      const dimension = grain.size * (1 - decay * 0.42);
      context.fillRect(
        x0 + grain.x + grain.vx * drift + curl,
        y0 + grain.y + grain.vy * drift + curl * 0.6,
        dimension,
        dimension,
      );
    }
    context.globalAlpha = 1;
  };

  const start = performance.now();
  const tick = (now: number) => {
    const fraction = Math.min(1, (now - start) / DISSOLVE_MS);
    draw(fraction);
    if (fraction < 1) {
      request = requestAnimationFrame(tick);
    } else {
      context.clearRect(0, 0, w, h);
      complete();
    }
  };
  draw(0);
  request = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(request);
    context.clearRect(0, 0, w, h);
  };
}
