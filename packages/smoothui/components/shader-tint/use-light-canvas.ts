"use client";

import { type RefObject, useEffect, useRef } from "react";
import { approach, easeColors, hexToRgb } from "./light";
import { FRAGMENT, VERTEX } from "./shader";
import type { Palette, Rgb } from "./types";

const MAX_DPR = 2;
/** Higher is snappier; the light glides between tiles in about 0.35 s. */
const GLIDE_RATE = 11;
const COLOR_RATE = 7;

export interface LightTarget {
  dark: boolean;
  palette: Palette;
  /** The press makes the light swell a little. */
  pressed: boolean;
  /** Light radius in CSS pixels. */
  radius: number;
  reducedMotion: boolean;
  /** Light center in CSS pixels, relative to the canvas parent. */
  x: number;
  y: number;
}

interface Frame {
  colors: Rgb[];
  dark: boolean;
  radius: number;
  time: number;
  x: number;
  y: number;
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/** One canvas, one program: `glow` picks which of the two layers it draws. */
function createLayer(canvas: HTMLCanvasElement, glow: boolean) {
  const gl = canvas.getContext("webgl", {
    alpha: glow,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    return null;
  }
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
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
    dark: at("uDark"),
    glow: at("uGlow"),
    radius: at("uRadius"),
    size: at("uSize"),
    time: at("uTime"),
  };

  return {
    dispose() {
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteBuffer(buffer);
    },
    draw(frame: Frame, dpr: number) {
      const [a, b, c] = frame.colors;
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform2f(u.center, frame.x * dpr, frame.y * dpr);
      gl.uniform1f(u.radius, frame.radius * dpr);
      gl.uniform1f(u.time, frame.time);
      gl.uniform1f(u.dark, frame.dark ? 1 : 0);
      gl.uniform1f(u.glow, glow ? 1 : 0);
      gl.uniform3fv(u.a, a ?? [0, 0, 0]);
      gl.uniform3fv(u.b, b ?? [0, 0, 0]);
      gl.uniform3fv(u.c, c ?? [0, 0, 0]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize(width: number, height: number) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },
  };
}

/**
 * Draws a light that glides to `target` on two canvases covering their
 * parent: `glowRef` under the tiles and `blendRef` on top. It runs while the
 * dock is on screen and stops when it scrolls away.
 */
export function useLightCanvas(
  refs: {
    blendRef: RefObject<HTMLCanvasElement | null>;
    glowRef: RefObject<HTMLCanvasElement | null>;
  },
  target: LightTarget | null
) {
  const { blendRef, glowRef } = refs;
  const live = useRef(target);

  useEffect(() => {
    live.current = target;
  });

  useEffect(() => {
    const blendCanvas = blendRef.current;
    const glowCanvas = glowRef.current;
    const host = blendCanvas?.parentElement;
    if (!(blendCanvas && glowCanvas && host)) {
      return;
    }
    const blend = createLayer(blendCanvas, false);
    const glow = createLayer(glowCanvas, true);
    if (!(blend && glow)) {
      return;
    }

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const width = Math.max(1, Math.round(host.clientWidth * dpr));
      const height = Math.max(1, Math.round(host.clientHeight * dpr));
      glow.resize(width, height);
      blend.resize(width, height);
    };
    resize();
    const resizer = new ResizeObserver(resize);
    resizer.observe(host);

    let visible = true;
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    watcher.observe(host);

    // Created on the first frame with a target, already in place.
    let state: Frame | null = null;

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = live.current;
      if (!(visible && goal)) {
        return;
      }
      state ??= {
        colors: goal.palette.map(hexToRgb),
        dark: goal.dark,
        radius: goal.radius,
        time: 0,
        x: goal.x,
        y: goal.y,
      };
      // Reduced motion: the light jumps to each tile and stops swirling.
      const step = goal.reducedMotion ? 1 : delta;
      const radius = goal.radius * (goal.pressed ? 1.18 : 1);
      state.x = approach(state.x, goal.x, step, GLIDE_RATE);
      state.y = approach(state.y, goal.y, step, GLIDE_RATE);
      state.radius = approach(state.radius, radius, step, GLIDE_RATE);
      easeColors(state.colors, goal.palette.map(hexToRgb), step, COLOR_RATE);
      state.dark = goal.dark;
      if (!goal.reducedMotion) {
        state.time += delta;
      }
      glow.draw(state, dpr);
      blend.draw(state, dpr);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      glow.dispose();
      blend.dispose();
    };
  }, [blendRef, glowRef]);
}
