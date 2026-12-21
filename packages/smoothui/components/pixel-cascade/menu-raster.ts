const CELL = 3;
export const FRACTURE_MARGIN = 15;

const fract = (value: number) => value - Math.floor(value);
const hash = (x: number, y: number) =>
  fract(Math.sin(x * 127.1 + y * 311.7) * 43_758.5453);

export function rasterMenu(panel: HTMLElement, width: number, height: number) {
  const snapshot = document.createElement("canvas");
  snapshot.width = width;
  snapshot.height = height;
  const context = snapshot.getContext("2d");
  if (!context) {
    return null;
  }

  const panelStyle = getComputedStyle(panel);
  const bounds = panel.getBoundingClientRect();
  const radius = Number.parseFloat(panelStyle.borderTopLeftRadius) || 0;
  context.beginPath();
  context.roundRect(0, 0, width, height, radius);
  context.clip();
  context.fillStyle = panelStyle.backgroundColor;
  context.fillRect(0, 0, width, height);
  if (Number.parseFloat(panelStyle.borderTopWidth) > 0) {
    context.strokeStyle = panelStyle.borderTopColor;
    context.stroke();
  }
  for (const row of panel.querySelectorAll<HTMLElement>("[role=option]")) {
    const rect = row.getBoundingClientRect();
    const style = getComputedStyle(row);
    const x = rect.x - bounds.x;
    const y = rect.y - bounds.y;
    context.fillStyle = style.backgroundColor;
    context.beginPath();
    context.roundRect(
      x,
      y,
      rect.width,
      rect.height,
      Number.parseFloat(style.borderTopLeftRadius) || 0,
    );
    context.fill();
    context.fillStyle = style.color;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.textBaseline = "middle";
    context.fillText(
      row.textContent?.trim() ?? "",
      x + Number.parseFloat(style.paddingLeft),
      y + rect.height / 2 + 0.3,
      rect.width - 34,
    );
    if (row.getAttribute("aria-selected") === "true") {
      const right = x + rect.width - 14;
      const mid = y + rect.height / 2;
      context.beginPath();
      context.moveTo(right - 5, mid);
      context.lineTo(right - 2, mid + 3);
      context.lineTo(right + 4, mid - 3);
      context.strokeStyle = style.color;
      context.lineWidth = 1.25;
      context.stroke();
    }
  }
  return snapshot;
}

export function paintMenuFracture(
  output: CanvasRenderingContext2D,
  texture: HTMLCanvasElement,
  progress: number,
  accent: string,
) {
  const { width, height } = texture;
  const m = FRACTURE_MARGIN;
  const depth = 46;
  const head = progress * (height + depth * 2) - depth;
  const solid = Math.min(
    height,
    Math.max(0, Math.floor((head - depth) / CELL) * CELL),
  );
  const tail = Math.min(height, Math.max(0, head + depth + CELL));

  output.clearRect(0, 0, output.canvas.width, output.canvas.height);
  if (solid > 0) {
    output.drawImage(texture, 0, 0, width, solid, m, m, width, solid);
  }

  for (let y = solid; y < tail; y += CELL) {
    for (let x = 0; x < width; x += CELL) {
      const rough = hash(x, y);
      const warp = Math.sin((x / width) * Math.PI) * 7 - Math.cos(x * 0.11) * 3;
      const distance = y - head - warp;
      if (distance > (rough - 0.5) * depth * 1.62) {
        continue;
      }
      const fractured = Math.max(0, Math.min(1, (distance + 30) / 55));
      const drift = (hash(y + 17, x + 23) - 0.5) * fractured;
      const sx = Math.min(CELL, width - x);
      const sy = Math.min(CELL, height - y);
      const nx = Math.round(m + x + drift * 19);
      const ny = Math.round(m + y + fractured * (rough * 12 - 5));
      output.globalAlpha = 1 - fractured * 0.63;
      output.drawImage(texture, x, y, sx, sy, nx, ny, sx, sy);
      if (rough > 0.81 && fractured > 0.17) {
        output.globalAlpha = fractured * 0.29;
        output.fillStyle = accent;
        output.fillRect(nx, ny, sx, sy);
      }
    }
  }
  output.globalAlpha = 1;
}
