"use client";

import { useEffect, useRef } from "react";

interface StageOptions {
  amount: number;
  detail?: number;
  grain: number;
  interactive: boolean;
  origin?: { x: number; y: number };
  paused: boolean;
  position?: { x: number; y: number };
  reduced: boolean;
  reverse?: boolean;
  speed: number;
  sweep?: boolean;
}

const vertex = `#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const library = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec2 pointer;
uniform vec2 originPoint;
uniform float time;
uniform float amount;
uniform float detail;
uniform float grain;
uniform float reverse;
uniform vec3 brandRGB;
uniform vec3 successRGB;
out vec4 pixel;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float terrain(vec2 p){
 float h=0.,w=.52;
 for(int i=0;i<5;i++){
  h+=w*noise(p);
  p=mat2(1.7,-1.15,1.15,1.7)*p+13.2;
  w*=.49;
 }
 return h;
}
vec3 paint(vec2 uv);
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec3 color=paint(uv);
 float dust=hash(gl_FragCoord.xy)-.5;
 pixel=vec4(clamp(color+dust*grain*.19,0.,1.),1.);
}
`;

function programFor(gl: WebGL2RenderingContext, source: string) {
  const program = gl.createProgram();
  if (!program) {
    return null;
  }
  for (const type of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(
      shader,
      type === gl.VERTEX_SHADER ? vertex : library + source,
    );
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createStage(
  canvas: HTMLCanvasElement,
  source: string,
  images: readonly string[],
  initial: StageOptions,
) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  const host = canvas.parentElement?.parentElement;
  if (!(gl && host)) {
    return;
  }
  const program = programFor(gl, source);
  if (!program) {
    return;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL program binding
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    amount: uniform("amount"),
    brand: uniform("brandRGB"),
    detail: uniform("detail"),
    grain: uniform("grain"),
    origin: uniform("originPoint"),
    pointer: uniform("pointer"),
    reverse: uniform("reverse"),
    size: uniform("size"),
    success: uniform("successRGB"),
    time: uniform("time"),
  };
  let options = initial;
  let visible = false;
  let pending = images.length;
  let disposed = false;
  let frame = 0;
  let last = 0;
  let elapsed = 0;
  let current = initial.amount;
  const swatch =
    u.brand || u.success ? document.createElement("canvas") : undefined;
  if (swatch) {
    swatch.width = 1;
    swatch.height = 1;
  }
  const swatchContext = swatch?.getContext("2d", { willReadFrequently: true });
  const paintTokens = () => {
    if (!swatchContext || gl.isContextLost()) {
      return;
    }
    const style = getComputedStyle(host);
    for (const [location, token] of [
      [u.brand, "--color-brand"],
      [u.success, "--color-success"],
    ] as const) {
      if (location) {
        swatchContext.fillStyle =
          style.getPropertyValue(token).trim() || style.color;
        swatchContext.fillRect(0, 0, 1, 1);
        const [r, g, b] = swatchContext.getImageData(0, 0, 1, 1).data;
        gl.uniform3f(location, r / 255, g / 255, b / 255);
      }
    }
  };
  paintTokens();
  const moving = () =>
    options.speed > 0 ||
    current !== options.amount ||
    Math.abs(tx - x) + Math.abs(ty - y) > 0.0001;
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  const draw = () => {
    if (disposed || pending || gl.isContextLost()) {
      return;
    }
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform2f(u.pointer, x, y);
    if (u.origin) {
      gl.uniform2f(u.origin, options.origin?.x ?? 0, options.origin?.y ?? 0);
    }
    gl.uniform1f(u.time, elapsed);
    gl.uniform1f(u.amount, current);
    if (u.detail) {
      gl.uniform1f(u.detail, options.detail ?? 0);
    }
    gl.uniform1f(u.grain, Math.max(0, Math.min(1, options.grain)));
    if (u.reverse) {
      gl.uniform1f(u.reverse, Number(Boolean(options.reverse)));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  };
  const tick = (now: number) => {
    frame = 0;
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    elapsed += dt * Math.max(0, options.speed);
    const step = dt / 0.4;
    current += Math.min(step, Math.max(-step, options.amount - current));
    const f = 1 - Math.exp(-dt * 6.5);
    x += (tx - x) * f;
    y += (ty - y) * f;
    draw();
    if (moving()) {
      frame = requestAnimationFrame(tick);
    }
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (disposed || pending || !visible || document.hidden) {
      return;
    }
    draw();
    if (!(options.paused || options.reduced) && moving()) {
      frame = requestAnimationFrame(tick);
    }
  };
  const resize = () => {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const scale = Math.min(
      2,
      window.devicePixelRatio,
      Math.sqrt(1_500_000 / (w * h)),
    );
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    sync();
  };
  const move = (event: PointerEvent) => {
    if (
      !options.interactive ||
      options.paused ||
      options.reduced ||
      event.pointerType === "touch" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const box = host.getBoundingClientRect();
    tx = (event.clientX - box.left) / box.width - 0.5;
    ty = 0.5 - (event.clientY - box.top) / box.height;
    if (!frame) {
      sync();
    }
  };
  const leave = () => {
    tx = 0;
    ty = 0;
    if (!frame) {
      sync();
    }
  };
  const textures = images.map((url, i) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    const texture = gl.createTexture();
    image.onload = () => {
      if (disposed || !texture) {
        return;
      }
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.uniform1i(uniform(`photo${i}`), i);
      pending--;
      sync();
    };
    image.src = url;
    return { image, texture };
  });
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const bounds = new ResizeObserver(resize);
  const theme = swatchContext
    ? new MutationObserver(() => {
        paintTokens();
        sync();
      })
    : undefined;
  theme?.observe(document.documentElement, {
    attributeFilter: ["class", "data-theme", "style"],
  });
  viewport.observe(canvas);
  bounds.observe(canvas);
  resize();
  document.addEventListener("visibilitychange", sync);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      bounds.disconnect();
      theme?.disconnect();
      viewport.disconnect();
      document.removeEventListener("visibilitychange", sync);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      for (const { image, texture } of textures) {
        image.onload = null;
        gl.deleteTexture(texture);
      }
      gl.deleteProgram(program);
      canvas.style.opacity = "0";
    },
    update(next: StageOptions) {
      options = next;
      if (!next.sweep || next.reduced || next.paused || !visible) {
        current = next.amount;
      }
      if (next.position && !next.reduced) {
        tx = next.position.x;
        ty = next.position.y;
      } else if (next.reduced || !next.interactive) {
        x = 0;
        y = 0;
        tx = 0;
        ty = 0;
      }
      // Input and spring updates should not reset the clock of an active sweep.
      if (frame && !next.paused && !next.reduced && !document.hidden) {
        return;
      }
      sync();
    },
  };
}

// Keep the canvas mounted across control changes. Recompile only on a source
// change or context restoration; drawing never reads layout.
export function useLightStage(
  source: string,
  options: StageOptions,
  first?: string,
  second?: string,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<ReturnType<typeof createStage>>(undefined);
  const settings = useRef(options);
  const {
    amount,
    detail,
    grain,
    interactive,
    origin,
    paused,
    position,
    reduced,
    reverse,
    speed,
    sweep,
  } = options;
  useEffect(() => {
    settings.current = {
      amount,
      detail,
      grain,
      interactive,
      origin,
      paused,
      position,
      reduced,
      reverse,
      speed,
      sweep,
    };
    controller.current?.update(settings.current);
  }, [
    amount,
    detail,
    grain,
    interactive,
    origin,
    paused,
    position,
    reduced,
    reverse,
    speed,
    sweep,
  ]);
  useEffect(() => {
    const node = canvas.current;
    if (!node) {
      return;
    }
    const start = () => {
      controller.current = createStage(
        node,
        source,
        [first, second].filter((url): url is string => Boolean(url)),
        settings.current,
      );
    };
    const stop = () => {
      controller.current?.dispose();
      controller.current = undefined;
    };
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
    };
    start();
    node.addEventListener("webglcontextlost", lost);
    node.addEventListener("webglcontextrestored", start);
    return () => {
      stop();
      node.removeEventListener("webglcontextlost", lost);
      node.removeEventListener("webglcontextrestored", start);
    };
  }, [source, first, second]);
  return canvas;
}
