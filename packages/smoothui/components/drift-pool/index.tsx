"use client";
import { cn } from "@repo/smoothui-utils";
import { useReducedMotion } from "motion/react";
import { type ComponentPropsWithRef, useEffect, useRef } from "react";
export type DriftPoolProps = ComponentPropsWithRef<"div"> & {
  paused?: boolean;
  count?: number;
  /** Increment to toss the pile. */
  shake?: number;
};
const colors = [
  "--color-blue",
  "--color-warning",
  "--color-brand",
  "--color-success",
  "--color-destructive",
  "--color-info",
];
function createBody(i: number, w: number, h: number) {
  const r = Math.min(
    w / 8,
    Math.min(w, h) * (0.054 + 0.027 * (1 + Math.sin(i * 17)) * 0.5),
  );
  return {
    angle: i * 0.6,
    i,
    r,
    spin: Math.sin(i * 3),
    vx: Math.sin(i * 43) * 49,
    vy: 0,
    x: r + (w - 2 * r) * ((0.29 + i * 0.618) % 1),
    y: r + (h - 2 * r) * (0.94 - ((i * 0.171) % 0.87)),
  };
}
type Body = ReturnType<typeof createBody>;
function render(
  ctx: CanvasRenderingContext2D,
  b: Body,
  palette: string[],
  eye: string,
) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.scale(b.r, b.r);
  ctx.fillStyle = palette[b.i % palette.length];
  ctx.beginPath();
  switch (b.i % 5) {
    case 0:
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      break;
    case 1:
      ctx.roundRect(-0.9, -0.9, 1.8, 1.8, 0.26);
      break;
    case 2:
      for (let n = 0; n < 6; n++) {
        const a = (n * Math.PI) / 3,
          x = Math.cos(a) * 0.56,
          y = Math.sin(a) * 0.56;
        ctx.moveTo(x + 0.5, y);
        ctx.arc(x, y, 0.5, 0, Math.PI * 2);
      }
      break;
    case 3:
      ctx.moveTo(-1, 0.52);
      ctx.quadraticCurveTo(-1, 0.87, -0.57, 0.87);
      ctx.lineTo(0.57, 0.87);
      ctx.quadraticCurveTo(1.13, 0.87, 0.94, 0.37);
      ctx.lineTo(0.29, -0.88);
      ctx.quadraticCurveTo(0, -1.28, -0.29, -0.88);
      ctx.closePath();
      break;
    default:
      ctx.roundRect(-1, -0.77, 2, 1.54, 0.76);
  }
  ctx.fill();
  ctx.fillStyle = eye;
  for (const x of [-0.22, 0.22]) {
    ctx.beginPath();
    ctx.roundRect(x - 0.1, -0.29, 0.2, 0.53, 0.1);
    ctx.fill();
  }
  ctx.restore();
}
function mount(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }
  let w = 1,
    h = 1,
    last = 0,
    frame = 0,
    visible = false,
    paused = true,
    reduced = false,
    shake = 0,
    held: Body | undefined;
  const cursor = { x: -1000, y: -1000 };
  let bodies: Body[] = [];
  function physics(dt: number) {
    for (const b of bodies) {
      if (b === held) {
        continue;
      }
      b.vy += 1250 * dt;
      const dx = b.x - cursor.x,
        dy = b.y - cursor.y,
        d = Math.hypot(dx, dy);
      if (!held && d < b.r * 2.6) {
        const f = ((2.6 * b.r - d) * dt * 34) / (1 + d);
        b.vx += dx * f;
        b.vy += dy * f;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
      b.spin *= 0.994;
    }
    solveContacts();
  }
  function solveContacts() {
    for (let iter = 0; iter < 5; iter++) {
      for (const [i, b] of bodies.entries()) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[j],
            x = a.x - b.x,
            y = a.y - b.y,
            r = a.r + b.r;
          if (x * x + y * y >= r * r) {
            continue;
          }
          const d = Math.hypot(x, y) || 1,
            nx = x / d,
            ny = y / d,
            overlap = r - d;
          const f = Math.min(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 0.66;
          if (b !== held) {
            b.x -= nx * overlap * 0.5;
            b.y -= ny * overlap * 0.5;
            b.vx += nx * f;
            b.vy += ny * f;
            b.spin += ny * f * 0.001;
          }
          if (a !== held) {
            a.x += nx * overlap * 0.5;
            a.y += ny * overlap * 0.5;
            a.vx -= nx * f;
            a.vy -= ny * f;
            a.spin -= ny * f * 0.001;
          }
        }
        if (b.x < b.r || b.x > w - b.r) {
          b.x = Math.max(b.r, Math.min(w - b.r, b.x));
          b.vx *= -0.55;
        }
        if (b.y > h - b.r) {
          b.y = h - b.r;
          b.vy = -Math.abs(b.vy) * 0.34;
          b.vx *= 0.93;
          b.spin *= 0.91;
        }
        if (b.y < b.r) {
          b.y = b.r;
          b.vy = Math.abs(b.vy) * 0.5;
        }
      }
    }
  }
  function paint() {
    if (!ctx) {
      return;
    }
    const css = getComputedStyle(canvas),
      palette = colors.map((token) => css.getPropertyValue(token).trim()),
      eye = css.getPropertyValue("--color-on-brand").trim();
    ctx.clearRect(0, 0, w, h);
    for (const body of bodies) {
      render(ctx, body, palette, eye);
    }
  }
  function update(now: number) {
    frame = 0;
    if (!visible || paused || reduced) {
      return;
    }
    const dt = Math.max(0, Math.min(0.032, (now - last) / 1000));
    last = now;
    physics(dt / 2);
    physics(dt / 2);
    paint();
    frame = requestAnimationFrame(update);
  }
  function restart() {
    cancelAnimationFrame(frame);
    last = performance.now();
    update(last);
    paint();
  }
  const resize = new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!(w && h)) {
      return;
    }
    const k = Math.min(devicePixelRatio, 2);
    canvas.width = w * k;
    canvas.height = h * k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    bodies = bodies.map((_, i) => createBody(i, w, h));
    for (let i = 0; i < 80; i++) {
      physics(1 / 90);
    }
    restart();
  });
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    restart();
  });
  function point(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    cursor.x = e.clientX - box.left;
    cursor.y = e.clientY - box.top;
  }
  function grab(e: PointerEvent) {
    if (!e.isPrimary || paused || reduced) {
      return;
    }
    point(e);
    held = bodies.find(
      (b) => Math.hypot(b.x - cursor.x, b.y - cursor.y) < b.r * 1.25,
    );
    if (held) {
      canvas.setPointerCapture(e.pointerId);
    }
  }
  function move(e: PointerEvent) {
    if (!(held || matchMedia("(hover:hover) and (pointer:fine)").matches)) {
      return;
    }
    point(e);
    if (held) {
      held.vx = Math.max(-800, Math.min(800, (cursor.x - held.x) * 20));
      held.vy = Math.max(-800, Math.min(800, (cursor.y - held.y) * 20));
      held.x = cursor.x;
      held.y = cursor.y;
    }
  }
  function release() {
    held = undefined;
    cursor.x = -1000;
    cursor.y = -1000;
  }
  canvas.addEventListener("pointerdown", grab);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("lostpointercapture", release);
  canvas.addEventListener("pointerleave", release);
  resize.observe(canvas);
  view.observe(canvas);
  return {
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      canvas.removeEventListener("pointerdown", grab);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", release);
      canvas.removeEventListener("pointerleave", release);
    },
    sync(total: number, stop: boolean, quiet: boolean, toss: number) {
      paused = stop;
      reduced = quiet;
      const n = Math.min(50, Math.max(0, Math.floor(total)));
      bodies = bodies.slice(0, n);
      while (bodies.length < n) {
        bodies.push(createBody(bodies.length, w, h));
      }
      if (toss !== shake && !quiet) {
        for (const b of bodies) {
          b.vx = 240 * Math.cos(b.i * 3.1 + toss);
          b.vy = -Math.sqrt(1500 * h) * (0.8 + 0.24 * Math.cos(b.i));
          b.spin = 7 * Math.sin(b.i * 15);
        }
      }
      shake = toss;
      restart();
    },
  };
}
export default function DriftPool({
  paused = false,
  count = 27,
  shake = 0,
  className,
  children,
  ...props
}: DriftPoolProps) {
  const reduced = useReducedMotion(),
    canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof mount>>(undefined);
  useEffect(() => {
    if (!canvas.current) {
      return;
    }
    const sim = mount(canvas.current);
    engine.current = sim;
    return () => sim?.dispose();
  }, []);
  useEffect(() => {
    engine.current?.sync(count, paused, !!reduced, shake);
  }, [count, paused, reduced, shake]);
  return (
    <div
      {...props}
      className={cn("relative isolate overflow-hidden bg-card", className)}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <canvas ref={canvas} className="size-full touch-none" />
      </div>
      {children}
    </div>
  );
}
