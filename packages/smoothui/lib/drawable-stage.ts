"use client";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

type DrawableContext = CanvasRenderingContext2D & {
  drawElementImage?: (
    element: Element,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => void;
};
type SourceCanvas = HTMLCanvasElement & { requestPaint?: () => void };
const android = /Android/i;
interface Settings {
  duration?: number;
  intensity: number;
  markFallback?: boolean;
  paused?: boolean;
  replay?: string | number;
  trigger: "press" | "move" | "reveal";
}
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
 uv=vec2(p.x,1.-p.y);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D page;
uniform vec2 size, cursor;
uniform float time, power;
uniform vec3 trail[12];
out vec4 color;
float noiseAt(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec4 readAt(vec2 p){return texture(page,clamp(p,vec2(.0001),vec2(.9999)));}
vec4 effect(vec2 p);
void main(){color=effect(uv);}
`;

function programFor(gl: WebGL2RenderingContext, source: string) {
  const program = gl.createProgram();
  if (!program) {
    return null;
  }
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment + source],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, code);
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

function renderer(canvas: HTMLCanvasElement, shader: string) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    return;
  }
  const program = programFor(gl, shader);
  if (!program) {
    return;
  }
  const texture = gl.createTexture();
  if (!texture) {
    gl.deleteProgram(program);
    return;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL program binding is not a React hook
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  }
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const location = (name: string) => gl.getUniformLocation(program, name);
  const size = location("size"),
    cursor = location("cursor"),
    time = location("time"),
    power = location("power"),
    trail = location("trail[0]");
  return {
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
    draw(
      x: number,
      y: number,
      t: number,
      strength: number,
      history: Float32Array,
    ) {
      gl.uniform2f(size, canvas.clientWidth, canvas.clientHeight);
      gl.uniform2f(cursor, x, y);
      gl.uniform1f(time, t);
      gl.uniform1f(power, strength);
      gl.uniform3fv(trail, history);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    upload(image: HTMLCanvasElement) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
  };
}

// Restricted fallback: only explicitly marked image boxes and single-line
// text runs are painted; the original DOM continues to provide semantics.
function paintMarkedSource(
  ctx: CanvasRenderingContext2D,
  source: HTMLElement,
  width: number,
  height: number,
) {
  const box = source.getBoundingClientRect();
  const marked = Array.from(
    source.querySelectorAll<HTMLElement>("[data-loupe-layer]"),
  );
  if (!(box.width && box.height && marked.length)) {
    return false;
  }
  ctx.save();
  ctx.scale(width / box.width, height / box.height);
  ctx.fillStyle = getComputedStyle(source).backgroundColor;
  ctx.fillRect(0, 0, box.width, box.height);
  for (const element of marked) {
    const rect = element.getBoundingClientRect();
    const x = rect.x - box.x;
    const y = rect.y - box.y;
    if (
      element instanceof HTMLImageElement &&
      element.complete &&
      element.naturalWidth
    ) {
      const ratio = Math.max(
        rect.width / element.naturalWidth,
        rect.height / element.naturalHeight,
      );
      const w = rect.width / ratio;
      const h = rect.height / ratio;
      ctx.drawImage(
        element,
        (element.naturalWidth - w) / 2,
        (element.naturalHeight - h) / 2,
        w,
        h,
        x,
        y,
        rect.width,
        rect.height,
      );
    } else if (!(element instanceof HTMLImageElement)) {
      const style = getComputedStyle(element);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.fillStyle = style.color;
      // CSS centres the font box in the line, not the em square that the
      // "middle" baseline uses. Large type drifts by several pixels otherwise.
      const text = element.textContent ?? "";
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
        ctx.measureText(text);
      ctx.fillText(text, x, y + (rect.height + up - down) / 2, rect.width);
    }
  }
  ctx.restore();
  return true;
}

// Keep the original in normal layout. Only a non-interactive snapshot goes
// into the drawable subtree; controls, forms and focus stay on the page.
export function attachDrawableSource(
  source: HTMLDivElement,
  output: HTMLCanvasElement,
  upload: (input: HTMLCanvasElement) => void,
  reset: () => void,
  markFallback = false,
  longestSide = 1920,
) {
  const input: SourceCanvas = document.createElement("canvas");
  const ctx: DrawableContext | null = input.getContext("2d");
  if (!ctx) {
    return;
  }
  const native =
    typeof ctx.drawElementImage === "function" &&
    typeof input.requestPaint === "function" &&
    !android.test(navigator.userAgent);
  input.inert = true;
  input.setAttribute("aria-hidden", "true");
  input.style.cssText =
    "position:absolute;inset:0;pointer-events:none;opacity:0;width:100%;height:100%";
  if (native) {
    input.setAttribute("content", "drawable");
  }
  output.after(input);
  let stopped = false;
  function submit() {
    try {
      if (!stopped) {
        upload(input);
        output.dataset.capture = native ? "drawable" : "image";
      }
    } catch {
      reset();
    }
  }
  function paint() {
    const target = input.firstElementChild;
    if (!(target && ctx?.drawElementImage) || stopped) {
      return;
    }
    try {
      ctx.clearRect(0, 0, input.width, input.height);
      ctx.drawElementImage(target, 0, 0, input.width, input.height);
      submit();
    } catch {
      reset();
    }
  }
  input.addEventListener("paint", paint);
  function capture() {
    reset();
    if (stopped || !ctx) {
      return;
    }
    const w = output.clientWidth,
      h = output.clientHeight;
    if (!(w && h)) {
      return;
    }
    const ratio = Math.min(
      window.devicePixelRatio,
      2,
      longestSide / Math.max(w, h),
    );
    const width = Math.max(1, Math.round(w * ratio)),
      height = Math.max(1, Math.round(h * ratio));
    if (width !== output.width || height !== output.height) {
      output.width = width;
      output.height = height;
    }
    input.width = width;
    input.height = height;
    if (!native) {
      if (markFallback && paintMarkedSource(ctx, source, width, height)) {
        submit();
        return;
      }
      const img = source.firstElementChild;
      if (
        !(img instanceof HTMLImageElement) ||
        source.childElementCount !== 1 ||
        !img.naturalWidth
      ) {
        return;
      }
      const scale = Math.max(
        width / img.naturalWidth,
        height / img.naturalHeight,
      );
      const iw = img.naturalWidth * scale,
        ih = img.naturalHeight * scale;
      ctx.drawImage(img, (width - iw) / 2, (height - ih) / 2, iw, ih);
      submit();
      return;
    }
    if (
      source.querySelector(
        "iframe,script,object,embed,canvas,video,input,textarea,select,form",
      ) ||
      Array.from(source.querySelectorAll("*")).some((el) =>
        el.localName.includes("-"),
      )
    ) {
      return;
    }
    const copy = source.cloneNode(true) as HTMLDivElement;
    copy.setAttribute("drawable", "");
    copy.style.opacity = "1";
    copy.style.width = `${w}px`;
    copy.style.height = `${h}px`;
    for (const el of copy.querySelectorAll("[id],[name]")) {
      el.removeAttribute("id");
      el.removeAttribute("name");
    }
    input.replaceChildren(copy);
    input.requestPaint?.();
  }
  const observer = new ResizeObserver(capture);
  observer.observe(output);
  const changes = new MutationObserver(capture);
  changes.observe(source, {
    attributeFilter: ["src", "class"],
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  const theme = new MutationObserver(capture);
  theme.observe(document.documentElement, {
    attributeFilter: ["class", "data-theme"],
    attributes: true,
  });
  source.addEventListener("load", capture, true);
  document.fonts?.addEventListener("loadingdone", capture);
  return () => {
    stopped = true;
    observer.disconnect();
    changes.disconnect();
    theme.disconnect();
    input.removeEventListener("paint", paint);
    input.remove();
    source.removeEventListener("load", capture, true);
    document.fonts?.removeEventListener("loadingdone", capture);
  };
}

export function useDrawableStage(
  shader: string,
  {
    intensity,
    markFallback,
    paused = false,
    duration = 1200,
    trigger,
    replay,
  }: Settings,
) {
  const source = useRef<HTMLDivElement>(null),
    output = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const restart = useRef<(() => void) | null>(null);
  useEffect(() => {
    const canvas = output.current,
      content = source.current,
      host = content?.parentElement;
    if (!(canvas && content && host) || reduced) {
      return;
    }
    const gpu = renderer(canvas, shader);
    if (!gpu) {
      return;
    }
    let frame = 0,
      ready = false,
      visible = true,
      start = -1,
      x = 0.5,
      y = 0.5;
    const history = new Float32Array(36);
    const times = new Float64Array(12).fill(-1e6);
    function hide() {
      if (canvas && content) {
        canvas.style.opacity = "0";
        content.style.opacity = "";
      }
      cancelAnimationFrame(frame);
    }
    function render(now: number) {
      if (!(canvas && content && gpu && ready && visible)) {
        return;
      }
      if (start < 0) {
        start = now;
      }
      const t = Math.max(0, (now - start) / Math.max(1, duration));
      if (t >= 1 && trigger === "reveal") {
        hide();
        return;
      }
      for (let i = 0; i < 12; i++) {
        history[3 * i + 2] = Math.max(0, (now - times[i]) / 1000);
      }
      gpu.draw(x, y, Math.min(1, t), intensity, history);
      content.style.opacity = "0";
      canvas.style.opacity = "1";
      if (!paused && duration > 0 && t < 1) {
        frame = requestAnimationFrame(render);
      } else if (trigger === "press") {
        hide();
      }
    }
    function refresh() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    }
    function record() {
      history.copyWithin(3, 0, 33);
      times.copyWithin(1, 0, 11);
      history[0] = x;
      history[1] = y;
      times[0] = performance.now();
    }
    function play() {
      start = -1;
      record();
      refresh();
    }
    restart.current = play;
    function reset() {
      ready = false;
      hide();
      if (canvas) {
        delete canvas.dataset.capture;
      }
    }
    const release = attachDrawableSource(
      content,
      canvas,
      (input) => {
        gpu.upload(input);
        ready = true;
        if (start < 0) {
          record();
        }
        refresh();
      },
      reset,
      markFallback,
    );
    function interact(e: PointerEvent) {
      if (!canvas || paused) {
        return;
      }
      const rect = canvas.getBoundingClientRect();
      x = (e.clientX - rect.left) / rect.width;
      y = (e.clientY - rect.top) / rect.height;
      if (trigger === "press" || performance.now() - times[0] > 35) {
        record();
      }
      start = performance.now();
      refresh();
    }
    const event = trigger === "move" ? "pointermove" : "pointerdown";
    if (trigger !== "reveal") {
      host.addEventListener(event, interact);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        refresh();
      } else {
        cancelAnimationFrame(frame);
      }
    });
    observer.observe(canvas);
    canvas.addEventListener("webglcontextlost", reset);
    return () => {
      restart.current = null;
      reset();
      release?.();
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", reset);
      host.removeEventListener(event, interact);
      gpu.dispose();
    };
  }, [shader, trigger, paused, intensity, reduced, duration, markFallback]);
  useEffect(() => {
    if (replay !== undefined) {
      restart.current?.();
    }
  }, [replay]);
  return { output, source };
}
