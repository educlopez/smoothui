"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Shader colors are light, not UI tokens: three `#rrggbb` per palette. */
export type Palette = readonly [string, string, string];

const BRAND = "#ff5600";
const PINK = "#f6a2b1";

/** Built on the brand orange and pink; the third color sets the mood. */
export const PALETTES = {
  day: ["#ffb35c", BRAND, "#ffd9a0"],
  night: ["#7d8bff", "#b9a6ff", PINK],
  warm: [BRAND, PINK, "#ffb35c"],
} as const satisfies Record<string, Palette>;

/** A press: where it landed inside the element, and a fresh id per press. */
export interface Press {
  bottom?: boolean;
  id: number;
  x: number;
  y: number;
}

const DURATION = 0.9;

const VERTEX = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;

/**
 * The light from the /lab shader-tint study, as a press: a ring of swirling
 * color that spreads from the finger, with a soft fill behind it, and fades
 * as it grows. Premultiplied, drawn with `screen` over the dark island.
 */
const FRAGMENT = `
precision mediump float;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uProgress;
uniform float uScale;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
const float TAU = 6.2831853;

vec3 swirl(float k) {
  k = fract(k) * 3.0;
  return k < 1.0 ? mix(uA, uB, k) : k < 2.0 ? mix(uB, uC, k - 1.0) : mix(uC, uA, k - 2.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 d = px - uCenter;
  float r = length(d);
  float reach = length(uSize) * 0.85;
  float ease = 1.0 - pow(1.0 - uProgress, 3.0);
  float radius = ease * reach;
  float width = 16.0 * uScale + radius * 0.25;
  float ring = exp(-pow((r - radius) / width, 2.0));
  float fill = exp(-pow(r / (radius + 1.0), 2.0) * 1.4) * 0.45;
  float angle = atan(d.y, d.x) / TAU;
  vec3 color = swirl(angle + uProgress * 0.6 + r / reach * 0.5);
  float fade = pow(1.0 - uProgress, 1.6);
  float alpha = min(1.0, (ring + fill) * fade);
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

const toRgb = (hex: string) =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255);

function createGlow(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    return null;
  }
  const shader = (type: number, source: string) => {
    const unit = gl.createShader(type);
    if (!unit) {
      return null;
    }
    gl.shaderSource(unit, source);
    gl.compileShader(unit);
    return gl.getShaderParameter(unit, gl.COMPILE_STATUS) ? unit : null;
  };
  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!(vertex && fragment && program)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  const activate = gl.useProgram.bind(gl);
  activate(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    a: at("uA"),
    b: at("uB"),
    c: at("uC"),
    center: at("uCenter"),
    progress: at("uProgress"),
    scale: at("uScale"),
    size: at("uSize"),
  };
  return {
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteBuffer(buffer);
      // Free the context only once the canvas has left the page: a remount
      // (React dev runs effects twice) reuses it and needs it alive.
      setTimeout(() => {
        if (!canvas.isConnected) {
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
      }, 0);
    },
    draw(
      palette: Palette,
      press: { x: number; y: number },
      progress: number,
      dpr: number
    ) {
      const [a, b, c] = palette.map(toRgb);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform2f(u.center, press.x * dpr, press.y * dpr);
      gl.uniform1f(u.progress, progress);
      gl.uniform1f(u.scale, dpr);
      gl.uniform3fv(u.a, a ?? [0, 0, 0]);
      gl.uniform3fv(u.b, b ?? [0, 0, 0]);
      gl.uniform3fv(u.c, c ?? [0, 0, 0]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/**
 * Covers its parent and plays the press light each time `press` changes.
 * It only draws during a press (under a second), then sits idle.
 */
export function PressGlow({
  palette,
  press,
}: {
  palette: Palette;
  press: Press | null;
}) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<ReturnType<typeof createGlow>>(null);
  const live = useRef(palette);
  live.current = palette;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    glowRef.current = createGlow(canvas);
    return () => {
      glowRef.current?.dispose();
      glowRef.current = null;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    const host = canvas?.parentElement;
    if (!(press && canvas && glow && host) || reduce) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Re-measured every frame: the island may be growing or shrinking while
    // the light plays.
    const fit = () => {
      const width = Math.max(1, Math.round(host.clientWidth * dpr));
      const height = Math.max(1, Math.round(host.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const progress = Math.min(1, (now - start) / 1000 / DURATION);
      fit();
      glow.draw(
        live.current,
        press.bottom ? { ...press, y: host.clientHeight - press.y } : press,
        progress,
        dpr
      );
      if (progress < 1) {
        frame = requestAnimationFrame(loop);
      } else {
        glow.clear();
      }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [press, reduce]);

  return (
    <canvas
      data-island-glow=""
      inert
      className="pointer-events-none absolute inset-0 size-full mix-blend-screen"
      ref={canvasRef}
    />
  );
}

/** Where a click landed inside its element; the middle for keyboard clicks. */
export function pressFrom(
  event: { clientX: number; clientY: number; currentTarget: Element },
  id: number
): Press {
  const box = event.currentTarget.getBoundingClientRect();
  const fromPointer = event.clientX !== 0 || event.clientY !== 0;
  return {
    id,
    x: fromPointer ? event.clientX - box.left : box.width / 2,
    y: fromPointer ? event.clientY - box.top : box.height / 2,
  };
}
