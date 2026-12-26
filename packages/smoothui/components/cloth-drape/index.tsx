"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import type { ComponentPropsWithRef } from "react";
import { type PointerEvent, useEffect, useRef } from "react";
export type ClothDrapeProps = Omit<
  ComponentPropsWithRef<"button">,
  "children"
> & { print?: string };
const columns = 38,
  rows = 40,
  stride = columns + 1;
function fabric(label: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = 800;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  ctx.scale(2, 2);
  const shirt = new Path2D(
    "M145 30 Q190 46 235 30 L310 54 Q322 57 330 75 L376 180 L315 208 L302 181 L310 382 Q190 394 70 382 L78 181 L65 208 L4 180 L50 75 Q58 57 70 54 Z",
  );
  ctx.fillStyle = color;
  ctx.fill(shirt);
  ctx.clip(shirt);
  ctx.filter = "brightness(45%)";
  ctx.beginPath();
  ctx.ellipse(190, 26, 45, 38, 0, 0, 7);
  ctx.fill();
  ctx.filter = "none";
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.strokeStyle = "currentColor";
  ctx.globalAlpha = 0.22;
  ctx.stroke();
  for (const x of [0, 380]) {
    ctx.save();
    ctx.translate(x, 0);
    if (x) {
      ctx.scale(-1, 1);
    }
    ctx.stroke(
      new Path2D("M72 55 Q55 114 78 181 M4 171 L70 199 M70 374 L190 380"),
    );
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--color-on-brand")
      .trim() || color;
  ctx.textAlign = "center";
  ctx.font = "900 32px system-ui";
  ctx.fillText(label, 190, 154, 192);
  const pixels = ctx.getImageData(0, 0, 760, 800);
  for (let y = 0; y < 800; y++) {
    for (let x = 0; x < 760; x++) {
      const u = (x - 380) / 380,
        v = y / 800,
        r = Math.abs(u),
        hem = Math.sin(23 * u + 3 * v);
      const shoulder = Math.sin(r * 32 + v * 6),
        underarm = Math.exp(-((r - 0.61) ** 2) * 140);
      const shade =
        0.92 +
        0.075 * hem * v +
        0.055 * shoulder -
        0.24 * underarm -
        0.11 * r +
        0.035 * Math.sin(x * 0.13 + y * 0.014) +
        0.024 * Math.sin(y * 2);
      const i = (y * 760 + x) * 4;
      for (let a = i; a < i + 3; a++) {
        pixels.data[a] *= shade;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
function simulate(
  canvas: HTMLCanvasElement,
  label: string,
  grab: { x: number; y: number; down: boolean; kick: boolean },
  reduced: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  const texture = fabric(label, getComputedStyle(canvas).color);
  const light = getComputedStyle(canvas)
      .getPropertyValue("--color-on-brand")
      .trim(),
    dark = getComputedStyle(canvas)
      .getPropertyValue("--color-brand-ink")
      .trim();
  const grid = Array.from({ length: stride * (rows + 1) }, (_, i) => {
    const x = (i % stride) * 10,
      y = Math.floor(i / stride) * 10;
    return { dx: 0, dy: 0, u: x, v: y, x, y };
  });
  let frame = 0,
    held = -1,
    rest = 0;
  function draw() {
    ctx?.clearRect(0, 0, 760, 800);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const k = j * stride + i,
          a = grid[k],
          b = grid[k + 1],
          c = grid[k + stride];
        const ax = (b.x - a.x) / 10,
          ay = (b.y - a.y) / 10,
          bx = (c.x - a.x) / 10,
          by = (c.y - a.y) / 10;
        const slope = Math.max(
          0.56,
          Math.min(1.38, 1 + (ax - 1) * 0.52 + bx * 0.32 - ay * 0.17),
        );
        ctx?.setTransform(ax, ay, bx, by, a.x * 2, a.y * 2);
        ctx?.drawImage(texture, i * 20, j * 20, 21, 21, 0, 0, 21, 21);
        if (ctx && Math.abs(slope - 1) > 0.035) {
          ctx.globalCompositeOperation = "source-atop";
          ctx.fillStyle = slope < 1 ? dark : light;
          ctx.globalAlpha = Math.abs(1 - slope) * 0.53;
          ctx.fillRect(0, 0, 20, 20);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
        }
      }
    }
    ctx?.resetTransform();
  }
  function step() {
    if (grab.down && held < 0) {
      let dist = Number.POSITIVE_INFINITY;
      grid.forEach(({ x, y }, i) => {
        const d = (x - grab.x) ** 2 + (y - grab.y) ** 2;
        if (d < dist) {
          dist = d;
          held = i;
        }
      });
    }
    if (!grab.down) {
      held = -1;
    }
    let max = 0;
    for (const [i, p] of grid.entries()) {
      const { u, v } = p;
      const weight = Math.min(1, Math.max(0, (v - 45) / 180));
      const side = (u - 190) / 190;
      let fx = (u - p.x - weight * side * 9) * 0.055,
        fy = (v - p.y + weight * (6 + 9 * side * side)) * 0.055;
      for (const h of [i - stride, i + stride, i - 1, i + 1]) {
        const q = grid[h];
        if (!q || Math.abs(q.u - u) > 10) {
          continue;
        }
        fx += 0.27 * (q.x - p.x + p.u - q.u);
        fy += 0.27 * (q.y - p.y + p.v - q.v);
      }
      if (held >= 0 || grab.kick) {
        const target = grid[held] ?? grid[31 * stride + 19];
        const w =
          0.64 * Math.exp(-((u - target.u) ** 2 + (v - target.v) ** 2) / 5600);
        // Pull the surrounding fabric by the same displacement as the grip.
        fx += w * ((grab.kick ? 248 : grab.x) - target.u + u - p.x);
        fy += w * ((grab.kick ? 250 : grab.y) - target.v + v - p.y);
      }
      const free = Math.min(
        1,
        Math.max(0, (v - 32) / 48 + Math.abs(side) * 0.22),
      );
      p.dx = (p.dx * 0.85 + fx) * free;
      p.dy = (p.dy * 0.85 + fy) * free;
      max = Math.max(max, Math.abs(p.dx), Math.abs(p.dy));
    }
    for (const p of grid) {
      p.x += p.dx;
      p.y += p.dy;
    }
    grab.kick = false;
    draw();
    rest = max < 0.04 ? rest + 1 : 0;
    frame = rest < 4 && !reduced ? requestAnimationFrame(step) : 0;
  }
  function wake() {
    rest = 0;
    if (reduced) {
      if (grab.down) {
        step();
      } else {
        held = -1;
        for (const p of grid) {
          p.x = p.u;
          p.y = p.v;
          p.dx = 0;
          p.dy = 0;
        }
        draw();
      }
    } else if (!frame) {
      step();
    }
  }
  wake();
  return { stop: () => cancelAnimationFrame(frame), wake };
}
export default function ClothDrape({
  print = "Studio",
  onPointerDown,
  onPointerMove,
  onLostPointerCapture,
  onClick,
  className,
  ...props
}: ClothDrapeProps) {
  const reduced = useReducedMotion(),
    canvas = useRef<HTMLCanvasElement>(null);
  const grab = useRef({ down: false, kick: false, x: 0, y: 0 }),
    engine = useRef<ReturnType<typeof simulate>>(undefined);
  useEffect(() => {
    if (!canvas.current) {
      return;
    }
    const sim = simulate(canvas.current, print, grab.current, !!reduced);
    engine.current = sim;
    return () => sim?.stop();
  }, [print, reduced]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    Object.assign(grab.current, {
      x: Math.min(380, Math.max(0, ((e.clientX - box.left) * 380) / box.width)),
      y: Math.min(400, Math.max(0, ((e.clientY - box.top) * 400) / box.height)),
    });
    engine.current?.wake();
  }
  return (
    <button
      {...props}
      type="button"
      className={cn(
        "focus-ring w-80 max-w-full cursor-grab touch-none text-blue outline-none enabled:active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      aria-label={props["aria-label"] ?? `Tug ${print} shirt`}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.currentTarget.disabled) {
          return;
        }
        if (!e.isPrimary || e.button !== 0 || e.defaultPrevented) {
          return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current.down = true;
        move(e);
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (e.currentTarget.disabled || e.defaultPrevented) {
          return;
        }
        if (grab.current.down && e.isPrimary) {
          move(e);
        }
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        grab.current.down = false;
        engine.current?.wake();
      }}
      onClick={(e) => {
        onClick?.(e);
        if (!(e.detail || e.defaultPrevented || reduced)) {
          grab.current.kick = true;
          engine.current?.wake();
        }
      }}
    >
      <canvas className="w-full" ref={canvas} width="760" height="800" />
    </button>
  );
}
