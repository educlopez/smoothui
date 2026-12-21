import { fragment, vertex } from "./shaders";

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    return shader;
  }
  gl.deleteShader(shader);
  return null;
}

function createShaderProgram(gl: WebGL2RenderingContext) {
  const v = compile(gl, gl.VERTEX_SHADER, vertex);
  const f = compile(gl, gl.FRAGMENT_SHADER, fragment);
  const program = v && f ? gl.createProgram() : null;
  if (program && v && f) {
    gl.attachShader(program, v);
    gl.attachShader(program, f);
    gl.linkProgram(program);
  }
  if (v) {
    gl.deleteShader(v);
  }
  if (f) {
    gl.deleteShader(f);
  }
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return program;
  }
  if (program) {
    gl.deleteProgram(program);
  }
  return null;
}

interface MeadowScene {
  canvas: HTMLCanvasElement;
  density: number;
  interactive: boolean;
  ready: (value: boolean) => void;
  reduced: boolean;
  text: string;
  wind: number;
}

export function mountMeadow({
  canvas,
  text,
  density,
  interactive,
  wind,
  reduced,
  ready,
}: MeadowScene) {
  const mask = document.createElement("canvas");
  const maskContext = mask.getContext("2d");
  const webglContext = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!(maskContext && webglContext)) {
    return;
  }
  const ctx = maskContext;
  const gl = webglContext;
  const program = createShaderProgram(gl);
  if (!program) {
    return;
  }
  const tex = gl.createTexture();
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL program binding, not a React hook
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const size = loc("size"),
    time = loc("time"),
    wakeLoc = loc("wakes[0]"),
    countLoc = loc("count"),
    ground = loc("ground");
  gl.uniform1f(loc("wind"), wind);

  const wakes = new Float32Array(32);
  const stamps = new Float64Array(8).fill(-10_000);
  let frame = 0,
    width = 0,
    height = 0,
    count = 0,
    index = 0,
    lastX = -1,
    lastY = -1,
    visible = true;
  const start = performance.now();
  function draw(now: number) {
    frame = 0;
    if (!(width && height && visible)) {
      return;
    }
    let active = false;
    for (let i = 0; i < 8; i++) {
      const age = Math.max(0, now - stamps[i]);
      const strength = Math.max(0, 1 - age / 900);
      wakes[i * 4 + 2] = strength * strength * (1 + wakes[i * 4 + 3]);
      active ||= strength > 0;
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(time, reduced ? 0 : (now - start) / 1000);
    gl.uniform4fv(wakeLoc, wakes);
    gl.uniform1i(ground, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.uniform1i(ground, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 10, count);
    if (!reduced && (wind > 0 || active)) {
      wake();
    }
  }
  function wake() {
    if (!frame && visible && width && height && !document.hidden) {
      frame = requestAnimationFrame(draw);
    }
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!(width && height)) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.8);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, width, height);
    count = Math.round(
      Math.min(45_000, Math.max(14_000, width * height * 0.39)) * density,
    );
    gl.uniform1i(countLoc, count);
    mask.width = 1024;
    mask.height = Math.max(1, Math.round((1024 * height) / width));
    const maxWidth = mask.width * 0.78;
    const font = Math.min(mask.height * 0.33, mask.width * 0.18);
    ctx.font = `850 ${font}px system-ui, sans-serif`;
    const fitted =
      font * Math.min(1, maxWidth / Math.max(1, ctx.measureText(text).width));
    ctx.font = `850 ${fitted}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, fitted * 0.035);
    ctx.strokeText(text, mask.width * 0.5, mask.height * 0.49);
    ctx.fillText(text, mask.width * 0.5, mask.height * 0.49);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    wake();
    ready(true);
  }
  function stir(event: PointerEvent) {
    if (
      reduced ||
      !interactive ||
      (event.pointerType === "touch" &&
        event.type === "pointermove" &&
        !event.buttons)
    ) {
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const distance = Math.hypot((x - lastX) * width, (y - lastY) * height);
    if (event.type === "pointermove" && distance < 5) {
      return;
    }
    wakes[index * 4] = x;
    wakes[index * 4 + 1] = y;
    wakes[index * 4 + 3] =
      event.type === "pointerdown" ? 1.2 : Math.min(0.72, distance / 44);
    stamps[index] = performance.now();
    index = (index + 1) % 8;
    lastX = x;
    lastY = y;
    wake();
  }
  const bounds = new ResizeObserver(resize);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      wake();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  const loss = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
    visible = false;
    ready(false);
  };
  bounds.observe(canvas);
  view.observe(canvas);
  canvas.addEventListener("pointermove", stir);
  canvas.addEventListener("pointerdown", stir);
  canvas.addEventListener("webglcontextlost", loss);
  document.addEventListener("visibilitychange", wake);
  resize();
  return () => {
    cancelAnimationFrame(frame);
    bounds.disconnect();
    view.disconnect();
    canvas.removeEventListener("pointermove", stir);
    canvas.removeEventListener("pointerdown", stir);
    canvas.removeEventListener("webglcontextlost", loss);
    document.removeEventListener("visibilitychange", wake);
    gl.deleteTexture(tex);
    gl.deleteProgram(program);
  };
}
