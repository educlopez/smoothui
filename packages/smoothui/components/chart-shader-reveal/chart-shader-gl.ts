"use client";

import type { ChartEffectRgb } from "./chart-effect-colors";

/** The looks of the shader reveal. */
export const SHADER_REVEAL_EFFECTS = [
  "aurora",
  "strings",
  "electric",
  "glitch",
  "matrix",
] as const;
export type ShaderRevealEffect = (typeof SHADER_REVEAL_EFFECTS)[number];

export interface ShaderRevealParam {
  default: number;
  label: string;
  max: number;
  min: number;
}

/** Settings of each effect, in the order they reach the shader. Pass any of them in `fx`. */
export const SHADER_REVEAL_EFFECT_PARAMS: Record<
  ShaderRevealEffect,
  Record<string, ShaderRevealParam>
> = {
  aurora: {
    coreWhite: { default: 0.55, label: "White-hot core", max: 1, min: 0 },
    glow: { default: 1, label: "Glow", max: 3, min: 0 },
    hueScale: { default: 1, label: "Hue scale", max: 4, min: 0.2 },
    hueSpeed: { default: 0.11, label: "Hue speed", max: 0.6, min: 0 },
    shimmer: { default: 0.85, label: "Shimmer", max: 2, min: 0 },
  },
  electric: {
    bloom: { default: 0.65, label: "Bloom", max: 3, min: 0 },
    bolts: { default: 4, label: "Bolts", max: 6, min: 1 },
    jagged: { default: 1, label: "Jaggedness", max: 4, min: 0 },
    lead: { default: 80, label: "Lead ahead", max: 300, min: 0 },
    paletteMix: { default: 1, label: "Palette tint", max: 1, min: 0 },
    strikeRate: { default: 1, label: "Strike rate", max: 3, min: 0.1 },
  },
  glitch: {
    blocks: { default: 0.035, label: "Block flashes", max: 0.2, min: 0 },
    rate: { default: 16, label: "Glitch rate", max: 60, min: 1 },
    rowSize: { default: 16, label: "Row band", max: 60, min: 4 },
    scanlines: { default: 0.22, label: "Scanlines", max: 1, min: 0 },
    split: { default: 9, label: "Colour split", max: 30, min: 0 },
    tear: { default: 70, label: "Row tear", max: 200, min: 0 },
  },
  matrix: {
    cell: { default: 9, label: "Glyph size", max: 20, min: 5 },
    glyphRate: { default: 1, label: "Glyph change", max: 4, min: 0 },
    paletteMix: { default: 1, label: "Palette tint", max: 1, min: 0 },
    rainSpeed: { default: 1, label: "Rain speed", max: 4, min: 0 },
    tail: { default: 7, label: "Rain tail", max: 30, min: 1 },
  },
  strings: {
    amplitude: { default: 1, label: "Amplitude", max: 3, min: 0 },
    count: { default: 9, label: "Strands", max: 12, min: 1 },
    crossFlash: { default: 1.4, label: "Line flash", max: 4, min: 0 },
    frequency: { default: 1, label: "Wave frequency", max: 4, min: 0.2 },
    haze: { default: 0.12, label: "Strand haze", max: 1, min: 0 },
    speed: { default: 1, label: "Speed", max: 4, min: 0 },
  },
};

/** The effect settings as eight numbers, defaults filled in, clamped to their ranges. */
export function packEffectParams(
  effect: ShaderRevealEffect,
  fx: Record<string, number> | undefined,
): number[] {
  const table = SHADER_REVEAL_EFFECT_PARAMS[effect];
  const values = Object.entries(table).map(([key, spec]) => {
    const v = fx?.[key];
    return typeof v === "number" && Number.isFinite(v)
      ? Math.min(spec.max, Math.max(spec.min, v))
      : spec.default;
  });
  while (values.length < 8) {
    values.push(0);
  }
  return values.slice(0, 8);
}

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// One fragment program for every effect. Coordinates are CSS pixels, y down, over the canvas (plot plus bleed).
const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uTime;
uniform float uFront;
uniform float uBand;
uniform float uTrail;
uniform float uWobble;
uniform float uWash;
uniform float uIntensity;
uniform float uLit;
uniform float uHover;
uniform float uHoverRadius;
uniform vec2 uPointer;
uniform float uHalftone;
uniform float uEffect;
uniform float uSeries;
uniform vec3 uPal0;
uniform vec3 uPal1;
uniform vec3 uPal2;
uniform vec3 uPal3;
uniform vec4 uFxA;
uniform vec4 uFxB;
// Capture mode: the chart's own pixels (premultiplied), bent by the light and drawn under it.
uniform sampler2D uChart;
uniform float uCapture;
uniform float uDistort;
uniform float uBlendMode;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float sq(float x) { return x * x; }
vec3 palette(float t) {
  float k = fract(t) * 4.0;
  if (k < 1.0) return mix(uPal0, uPal1, k);
  if (k < 2.0) return mix(uPal1, uPal2, k - 1.0);
  if (k < 3.0) return mix(uPal2, uPal3, k - 2.0);
  return mix(uPal3, uPal0, k - 3.0);
}
vec4 maskAt(vec2 px) { return texture2D(uMask, px / uRes); }
float near(vec2 px, float r) {
  float m = 0.0;
  m = max(m, maskAt(px + vec2(r, 0.0)).a);
  m = max(m, maskAt(px - vec2(r, 0.0)).a);
  m = max(m, maskAt(px + vec2(0.0, r)).a);
  m = max(m, maskAt(px - vec2(0.0, r)).a);
  m = max(m, maskAt(px + vec2(r, r) * 0.7071).a);
  m = max(m, maskAt(px - vec2(r, r) * 0.7071).a);
  m = max(m, maskAt(px + vec2(r, -r) * 0.7071).a);
  m = max(m, maskAt(px + vec2(-r, r) * 0.7071).a);
  return m;
}

void main() {
  vec2 px = vUv * uRes;
  vec4 m = maskAt(px);
  float cov = m.a;
  float halo = max(near(px, 3.0), near(px, 9.0) * 0.6);
  float edge = clamp(halo - cov * 0.65, 0.0, 1.0);

  // Where the light is: a wavefront at uFront with a trail behind it, an afterglow over everything (uLit),
  // and a pool around the pointer.
  float wave = 0.0;
  float core = 0.0;
  if (uFront > -0.5) {
    float bend = (noise(vec2(px.y * 0.02, uTime * 0.7)) - 0.5) * 2.0 * uWobble;
    float d = uFront + bend - px.x;
    float lead = uEffect > 1.5 && uEffect < 2.5 ? uFxA.w : 0.0;
    float band = exp(-sq(d / max(1.0, uBand)));
    float trail = d > 0.0 ? exp(-d / max(1.0, uTrail)) : 0.0;
    float ahead = d < 0.0 && d > -lead ? (1.0 + d / max(1.0, lead)) * 0.6 : 0.0;
    wave = max(max(band, trail * 0.7), ahead);
    core = band;
  }
  float pool = uHover * smoothstep(uHoverRadius, 0.0, distance(px, uPointer));
  float amount = clamp(max(max(wave, uLit), pool), 0.0, 1.0);

  // Capture: sample the chart where the light pushes it. The front ripples the pixels it crosses, the pointer's pool
  // magnifies them, and glitch tears whole rows.
  vec4 base = vec4(0.0);
  if (uCapture > 0.5) {
    vec2 disp = vec2(0.0);
    if (uFront > -0.5) {
      float rip = exp(-sq((uFront - px.x) / max(1.0, uBand * 1.5)));
      disp += vec2(sin(px.y * 0.08 + uTime * 9.0) * 6.0, (noise(vec2(px.x * 0.05, uTime * 3.0)) - 0.5) * 10.0) * rip;
    }
    vec2 toPointer = px - uPointer;
    disp += toPointer * uHover * smoothstep(uHoverRadius, 0.0, length(toPointer)) * 0.18;
    if (uEffect > 2.5 && uEffect < 3.5) {
      float gRow = floor(px.y / uFxA.z);
      float gTick = floor(uTime * uFxA.w);
      disp.x += (hash(vec2(gRow, gTick)) - 0.5) * 2.0 * uFxA.x * step(0.6, hash(vec2(gRow * 3.1, gTick))) * amount;
    }
    base = texture2D(uChart, (px - disp * uDistort) / uRes);
  }
  if (amount <= 0.001) { gl_FragColor = base; return; }

  vec3 tone = palette(px.x / uRes.x + uTime * 0.05);
  if (uSeries > 0.5 && cov > 0.01) tone = m.rgb / cov;
  else if (uSeries > 0.5 && halo > 0.01) tone = maskAt(px + vec2(0.0, 3.0)).rgb / max(0.01, maskAt(px + vec2(0.0, 3.0)).a);
  vec3 col = vec3(0.0);
  float a = 0.0;

  if (uEffect < 0.5) {
    // aurora
    vec3 hue = uSeries > 0.5 ? tone : palette(px.x / uRes.x * uFxA.y + uTime * uFxA.x);
    float sh = 0.5 + 0.5 * noise(px * 0.03 + vec2(uTime * 1.3, -uTime)) * uFxB.x;
    float body = cov * uWash * sh;
    float rim = edge * uFxA.w;
    a = (body + rim) * amount;
    col = mix(hue, vec3(1.0), uFxA.z * core * cov);
  } else if (uEffect < 1.5) {
    // strings
    float count = uFxA.x;
    float s = 0.0;
    for (int i = 0; i < 12; i++) {
      if (float(i) >= count) break;
      float fi = float(i);
      float y = sin(px.x * 0.02 * uFxA.z + uTime * uFxA.w * (0.6 + 0.15 * fi) + fi * 1.7) * 6.0 * uFxA.y;
      float off = (halo - 0.5) * 14.0;
      s += exp(-sq((off - y) * 0.35)) / (1.0 + fi * 0.15);
    }
    float flash = edge * cov * uFxB.x;
    a = (s * halo * 0.35 + flash + halo * uFxB.y) * amount;
    col = mix(tone, vec3(1.0), clamp(flash, 0.0, 1.0));
  } else if (uEffect < 2.5) {
    // electric
    float strike = floor(uTime * 9.0 * uFxA.z);
    float bolt = 0.0;
    for (int i = 0; i < 6; i++) {
      if (float(i) >= uFxA.x) break;
      float n = noise(vec2(px.x * 0.06 * (0.5 + uFxA.y), strike + float(i) * 13.0));
      float target = (n - 0.5) * 10.0 * uFxA.y;
      float off = (halo - cov) * 12.0;
      bolt += exp(-sq((off - target) * 0.9));
    }
    bolt *= step(0.02, halo);
    vec3 pale = mix(tone, vec3(1.0), 0.55);
    vec3 bloomTone = mix(pale, tone, uFxB.y);
    a = (bolt + halo * uFxB.x * 0.6) * amount;
    col = mix(bloomTone, vec3(1.0), clamp(bolt * 0.8, 0.0, 1.0));
  } else if (uEffect < 3.5) {
    // glitch, light only: torn rows and split channels of the marks
    float row = floor(px.y / uFxA.z);
    float tick = floor(uTime * uFxA.w);
    float tear = (hash(vec2(row, tick)) - 0.5) * 2.0 * uFxA.x * step(0.6, hash(vec2(row * 3.1, tick)));
    float r = maskAt(px + vec2(tear + uFxA.y, 0.0)).a;
    float g = maskAt(px + vec2(tear, 0.0)).a;
    float b = maskAt(px + vec2(tear - uFxA.y, 0.0)).a;
    float block = step(1.0 - uFxB.x, hash(floor(px / 24.0) + tick));
    float scan = 1.0 - uFxB.y * step(0.5, fract(px.y / 3.0));
    vec3 split = vec3(r, g, b);
    a = max(max(r, g), b) * scan * amount + block * halo * amount;
    col = mix(tone, vec3(1.0), 0.25) * split + block;
  } else {
    // matrix
    float cell = uFxA.x;
    vec2 c = floor(px / cell);
    vec2 f = fract(px / cell);
    float colPhase = hash(vec2(c.x, 7.0));
    float head = fract(uTime * 0.35 * uFxA.y + colPhase) * (uRes.y / cell + uFxA.w);
    float dist = head - c.y;
    float rain = dist >= 0.0 && dist < uFxA.w ? 1.0 - dist / uFxA.w : 0.0;
    float glyphT = floor(uTime * 6.0 * uFxA.z + hash(c) * 10.0);
    vec2 sub = floor(f * 3.0);
    float glyph = step(0.45, hash(c * 1.3 + sub + glyphT)) * step(0.12, f.x) * step(0.12, f.y);
    vec3 pale = mix(tone, vec3(1.0), 0.45);
    vec3 ink = mix(pale, tone, uFxB.x);
    float headGlow = dist >= 0.0 && dist < 1.0 ? 1.0 : 0.0;
    a = glyph * rain * max(cov, edge * 0.6) * amount;
    col = mix(ink, vec3(1.0), headGlow * 0.7);
  }

  if (uHalftone > 0.5) {
    vec2 hc = fract(px / uHalftone) - 0.5;
    float dotR = sqrt(clamp(a, 0.0, 1.0)) * 0.55;
    a = step(length(hc), dotR) * min(1.0, a * 1.5 + 0.2);
  }
  a = clamp(a * uIntensity, 0.0, 1.0);
  vec4 light = vec4(col * a, a);
  if (uCapture < 0.5) { gl_FragColor = light; return; }
  // The canvas now holds the chart, so the blend happens here: 0 over, 1 add, 2 screen.
  if (uBlendMode < 0.5) gl_FragColor = light + base * (1.0 - a);
  else if (uBlendMode < 1.5) gl_FragColor = min(base + light, vec4(1.0));
  else gl_FragColor = base + light - base * light;
}
`;

const BLEND_MODES = ["normal", "plus-lighter", "screen"] as const;

export interface ShaderRevealUniforms {
  band: number;
  /** Blend of the light over the captured chart (capture mode only). */
  blend?: "plus-lighter" | "normal" | "screen";
  /** Draw the captured chart under the light (`setChart` first). */
  capture?: boolean;
  /** How far the light bends the captured pixels, 0 to 2. */
  distort?: number;
  effect: ShaderRevealEffect;
  /** Front position in canvas pixels, or -1 for no front. */
  front: number;
  fx: number[];
  halftone: number;
  hover: number;
  hoverRadius: number;
  intensity: number;
  lit: number;
  palette: [ChartEffectRgb, ChartEffectRgb, ChartEffectRgb, ChartEffectRgb];
  pointer: [number, number];
  series: boolean;
  time: number;
  trail: number;
  wash: number;
  wobble: number;
}

/** The WebGL side of the shader reveal: one full-canvas quad, one program, a mask texture. */
export class ShaderRevealRenderer {
  readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly texture: WebGLTexture;
  private readonly chartTexture: WebGLTexture;
  private readonly buffer: WebGLBuffer;
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  private constructor(
    gl: WebGLRenderingContext,
    program: WebGLProgram,
    texture: WebGLTexture,
    chartTexture: WebGLTexture,
    buffer: WebGLBuffer,
  ) {
    this.gl = gl;
    this.program = program;
    this.texture = texture;
    this.chartTexture = chartTexture;
    this.buffer = buffer;
  }

  /** A renderer on `canvas`, or null where WebGL is missing or the program fails to build. Never throws. */
  static create(canvas: HTMLCanvasElement): ShaderRevealRenderer | null {
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = (canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
      }) ??
        canvas.getContext(
          "experimental-webgl",
        )) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl || typeof gl.createShader !== "function") {
      return null;
    }
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) {
        return null;
      }
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!(vs && fs && program)) {
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      return null;
    }
    const buffer = gl.createBuffer();
    const texture = gl.createTexture();
    const chartTexture = gl.createTexture();
    if (!(buffer && texture && chartTexture)) {
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // The chart texture starts as one clear pixel, so the sampler is complete before the first capture.
    gl.bindTexture(gl.TEXTURE_2D, chartTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(4),
    );
    return new ShaderRevealRenderer(gl, program, texture, chartTexture, buffer);
  }

  /** Uploads the marks: a canvas whose alpha is coverage and whose colour is the mark's own colour. */
  setMask(source: HTMLCanvasElement | OffscreenCanvas) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      source as TexImageSource,
    );
  }

  /** Uploads the captured chart: a canvas the size of this one, holding the chart's own pixels. */
  setChart(source: HTMLCanvasElement) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.chartTexture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  private uniform(name: string) {
    if (!this.locations.has(name)) {
      this.locations.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.locations.get(name) ?? null;
  }

  /** Draws one frame. `cssWidth` and `cssHeight` are the canvas size in CSS pixels. */
  render(cssWidth: number, cssHeight: number, u: ShaderRevealUniforms) {
    const { gl } = this;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook.
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const pos = gl.getAttribLocation(this.program, "aPos");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.uniform("uMask"), 0);
    gl.uniform2f(this.uniform("uRes"), cssWidth, cssHeight);
    gl.uniform1f(this.uniform("uTime"), u.time);
    gl.uniform1f(this.uniform("uFront"), u.front);
    gl.uniform1f(this.uniform("uBand"), u.band);
    gl.uniform1f(this.uniform("uTrail"), u.trail);
    gl.uniform1f(this.uniform("uWobble"), u.wobble);
    gl.uniform1f(this.uniform("uWash"), u.wash);
    gl.uniform1f(this.uniform("uIntensity"), u.intensity);
    gl.uniform1f(this.uniform("uLit"), u.lit);
    gl.uniform1f(this.uniform("uHover"), u.hover);
    gl.uniform1f(this.uniform("uHoverRadius"), u.hoverRadius);
    gl.uniform2f(this.uniform("uPointer"), u.pointer[0], u.pointer[1]);
    gl.uniform1f(this.uniform("uHalftone"), u.halftone);
    gl.uniform1f(
      this.uniform("uEffect"),
      SHADER_REVEAL_EFFECTS.indexOf(u.effect),
    );
    gl.uniform1f(this.uniform("uSeries"), u.series ? 1 : 0);
    for (const [i, c] of u.palette.entries()) {
      gl.uniform3f(this.uniform(`uPal${i}`), c[0], c[1], c[2]);
    }
    gl.uniform4f(this.uniform("uFxA"), u.fx[0], u.fx[1], u.fx[2], u.fx[3]);
    gl.uniform4f(this.uniform("uFxB"), u.fx[4], u.fx[5], u.fx[6], u.fx[7]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.chartTexture);
    gl.uniform1i(this.uniform("uChart"), 1);
    gl.uniform1f(this.uniform("uCapture"), u.capture ? 1 : 0);
    gl.uniform1f(this.uniform("uDistort"), u.distort ?? 1);
    gl.uniform1f(
      this.uniform("uBlendMode"),
      BLEND_MODES.indexOf(u.blend ?? "normal"),
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Frees the GPU objects and the context, so a page with many charts never runs out of contexts. */
  /** Frees the GPU objects. `loseContext` also releases the context; pass false when the canvas may be reused
   * (a StrictMode remount reuses the same canvas, and a lost context cannot compile again). */
  dispose(loseContext = true) {
    const { gl } = this;
    gl.deleteTexture(this.texture);
    gl.deleteTexture(this.chartTexture);
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
    if (loseContext) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }

  /** Releases the context once the canvas has left the page, so a page with many charts never runs out. */
  releaseWhenDetached(canvas: HTMLCanvasElement) {
    const { gl } = this;
    setTimeout(() => {
      if (!canvas.isConnected) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    }, 0);
  }
}
