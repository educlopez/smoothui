import { createPrismPass } from "./prism-pass";
import { createProgram } from "./program";

const effects = {
  bloom: 13,
  fan: 3,
  float: 8,
  flow: 4,
  foil: 1,
  gel: 12,
  orbit: 10,
  relay: 11,
  scan: 7,
  spin: 6,
  swing: 5,
  tilt: 9,
  wave: 2,
} as const;
export type TunnelMotion = keyof typeof effects;

const VERTEX = `
precision mediump float;
attribute vec2 corner;
uniform vec3 leftEdge;
uniform vec3 rightEdge;
uniform float edge;
uniform float sceneScale;
varying vec2 uv;
void main() {
  vec3 p = mix(leftEdge, rightEdge, corner.x);
  float bleed = .16 * edge;
  gl_Position = vec4(p.x * p.z * sceneScale, (2. * corner.y - 1.) * (1. + bleed) * p.y * p.z, 0., p.z);
  uv = vec2(corner.x, corner.y * (1. + bleed) - .5 * bleed);
}
`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D photo;
uniform vec2 crop;
uniform float edge;
uniform float direction;
uniform float stretch;
uniform float fringe;
uniform float haze;
uniform vec2 animation;
uniform vec3 accent;
varying vec2 uv;
vec2 turn(vec2 p, vec2 pivot, float angle) {
  float c = cos(angle), s = sin(angle);
  return pivot + mat2(c, s, -s, c) * (p - pivot);
}
void main() {
  float band = mix(uv.x, 1. - uv.x, step(direction, 0.));
  float exitMix = edge * smoothstep(.16, 1., band);
  float foldedU = mix(uv.x, .5 + (uv.x - .5) / (1. + stretch * exitMix * 6.), exitMix);
  vec2 tex = .5 + (vec2(foldedU, clamp(1. - uv.y, 0., 1.)) - .5) * crop;
  float separation = direction * fringe * exitMix * .065;
  float mode = animation.x;
  float t = animation.y;
  vec2 p = tex - .5;
  if (mode == ${effects.wave}. || mode == ${effects.gel}.) {
    tex.y += .037 * sin(7. * p.x + 4. * t) * (1. - 4. * p.y * p.y);
    tex.x += .048 * p.x * sin(3. * t);
  } else if (mode == ${effects.fan}.) {
    tex.x += p.x * (.09 + .09 * cos(3. * t)) * (1. - p.y);
    tex = turn(tex, vec2(.5,.75), .038 * sin(3. * t));
  } else if (mode == ${effects.flow}.) {
    float mask = 1. - smoothstep(.19, .33, max(abs(p.x) * .75, abs(p.y)));
    tex += mask * vec2(.045 * sin(p.y * 8. + 2. * t), .064 * cos(p.x * 7. + 3. * t));
  } else if (mode == ${effects.swing}.) {
    tex = turn(tex, vec2(.5,.04), .19 * sin(5. * t));
  } else if (mode == ${effects.spin}. || mode == ${effects.bloom}. || mode == ${effects.orbit}.) {
    tex = turn(tex, vec2(.5), mode == ${effects.orbit}. ? .31 * sin(2. * t) : -t);
  } else if (mode == ${effects.float}.) {
    tex.y += .021 * sin(4. * t);
  } else if (mode == ${effects.tilt}. || mode == ${effects.foil}.) {
    tex.x += p.x * (.055 + .055 * cos(3. * t));
    tex.y += p.x * .045 * sin(3. * t);
  }
  vec4 base = texture2D(photo, tex);
  if (mode > 0. && max(abs(tex.x - .5), abs(tex.y - .5)) > .5) base.a = 0.;
  // Texture samples are premultiplied so transparent pixels cannot tint a mip.
  vec3 light = base.rgb / max(base.a, .0001);
  if (abs(separation) > .00001) {
    vec4 red = texture2D(photo, tex + vec2(separation, 0.));
    vec4 blue = texture2D(photo, tex - vec2(separation, 0.));
    light.rb = vec2(red.r / max(red.a, .0001), blue.b / max(blue.a, .0001));
  }
  if (mode == ${effects.foil}.) {
    float d = p.x + p.y * .48 + .65 * sin(3. * t);
    vec3 spectrum = .55 + .45 * cos(17. * d + vec3(0.,2.,4.));
    light += (1. - light) * spectrum * .78 * exp(-24. * d * d);
  } else if (mode == ${effects.scan}.) {
    float d = p.y - .16 * sin(4. * t);
    float beam = exp(-abs(d) * 230.) + .49 * exp(-abs(d) * 34.);
    light = mix(light, accent, min(beam,1.));
  }
  // Tint only the isolated material or connector, never the entire gallery.
  float material = abs(mode);
  if (material == ${effects.bloom}. || material == ${effects.gel}.) {
    float hi = max(light.r, max(light.g,light.b));
    float lo = min(light.r, min(light.g,light.b));
    light = mix(accent * hi, vec3(hi), lo / max(hi,.001));
  } else if (material == ${effects.relay}. && (tex.y < .417 || tex.x > .861)) {
    float pulse = mode > 0. ? exp(-70. * pow(abs(tex.x - .7 - .31 * sin(3. * t)), 2.)) : 0.;
    light = mix(accent, vec3(1.), pulse * .55);
  }
  float spill = max(-uv.y, uv.y - 1.);
  if (spill > 0.) {
    gl_FragColor = vec4(mix(light, vec3(1.), .25), haze * exitMix * exp(-spill * 60.) * .38 * base.a);
  } else {
    gl_FragColor = vec4(light, base.a);
  }
}
`;

export interface TunnelOptics {
  centerHeight: number;
  fold: number;
  fringe: number;
  haze: number;
  prism: number;
  spacing: number;
  stretch: number;
}

const wrap = (index: number, length: number) =>
  ((index % length) + length) % length;

export function tunnelIndex(position: number, length: number) {
  return length ? wrap(Math.round(position), length) : 0;
}

const curve = (t: number) => Math.sinh(2.16 * t) / Math.sinh(2.16);
const depth = (t: number) => Math.cosh(2.16 * t);
const isPowerOfTwo = (size: number) => Number.isInteger(Math.log2(size));
const MIN_RENDER_SCALE = 1.25;
const MAX_RENDER_SCALE = 2;
const MAX_RENDER_WIDTH = 3000;
const MAX_RENDER_PIXELS = 1_800_000;

interface CardTexture {
  cropX: number;
  cropY: number;
  texture: WebGLTexture;
}

export function createTunnelRenderer(
  canvas: HTMLCanvasElement,
  items: readonly { src: string; motion?: TunnelMotion }[],
  invalidate: () => void,
) {
  const sources = items.map(({ src }) => src);
  const modes = items.map(({ motion }) => (motion ? effects[motion] : 0));
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    depth: false,
  });
  if (!gl) {
    return null;
  }
  const program = createProgram(gl, VERTEX, FRAGMENT);
  const quad = gl.createBuffer();
  if (!(program && quad)) {
    gl.deleteProgram(program);
    gl.deleteBuffer(quad);
    return null;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: This activates a WebGL program, not a React hook.
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const locations = Object.fromEntries(
    [
      "leftEdge",
      "rightEdge",
      "sceneScale",
      "edge",
      "animation",
      "accent",
      "crop",
      "direction",
      "stretch",
      "fringe",
      "haze",
    ].map((key) => [key, gl.getUniformLocation(program, key)]),
  );
  const animateCard = (index: number, time: number) => {
    // Bound the phase for mediump devices and stagger repeated effects.
    gl.uniform2f(
      locations.animation,
      time > 0 ? modes[index] : -modes[index],
      ((time % 12) / 12) * Math.PI * 2 + index * 0.43,
    );
  };
  gl.uniform1i(gl.getUniformLocation(program, "photo"), 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  gl.clearColor(0, 0, 0, 0);
  const textures = new Map<number, CardTexture>();
  const settled = new Set<number>();
  const images: HTMLImageElement[] = [];

  for (const [index, src] of sources.entries()) {
    const image = new Image();
    images.push(image);
    image.crossOrigin = "anonymous";
    const finish = () => {
      settled.add(index);
      invalidate();
    };
    image.onerror = finish;
    image.onload = () => {
      const texture = gl.createTexture();
      if (!texture) {
        finish();
        return;
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      const canMipmap =
        isPowerOfTwo(image.naturalWidth) && isPowerOfTwo(image.naturalHeight);
      if (canMipmap) {
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        canMipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const aspect = image.naturalWidth / image.naturalHeight;
      textures.set(index, {
        cropX: Math.min(1, 1 / aspect),
        cropY: Math.min(1, aspect),
        texture,
      });
      finish();
    };
    image.src = src;
  }

  let prism: ReturnType<typeof createPrismPass> | undefined;
  // Canvas 2D resolves the CSS token (including OKLCH) into sRGB only on theme changes.
  const swatch = modes.some(Boolean)
    ? document.createElement("canvas").getContext("2d")
    : null;
  const updateAccent = () => {
    if (!swatch) {
      return;
    }
    swatch.fillStyle = getComputedStyle(canvas)
      .getPropertyValue("--color-brand")
      .trim();
    swatch.fillRect(0, 0, 1, 1);
    const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL program binding.
    gl.useProgram(program);
    gl.uniform3f(locations.accent, r / 255, g / 255, b / 255);
    invalidate();
  };
  const theme = new MutationObserver(updateAccent);
  if (swatch) {
    updateAccent();
    theme.observe(document.documentElement, {
      attributeFilter: ["style", "class", "data-theme"],
      attributes: true,
    });
  }
  return {
    destroy() {
      theme.disconnect();
      prism?.dispose();
      for (const image of images) {
        image.onload = null;
        image.onerror = null;
      }
      for (const { texture } of textures.values()) {
        gl.deleteTexture(texture);
      }
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
    draw(
      position: number,
      bend: number,
      direction: number,
      optics: TunnelOptics,
      prismTime: number,
    ) {
      if (!textures.size) {
        return false;
      }
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!(width && height)) {
        return false;
      }
      const ratio = Math.min(
        Math.max(window.devicePixelRatio || 1, MIN_RENDER_SCALE),
        MAX_RENDER_SCALE,
        MAX_RENDER_WIDTH / width,
        Math.sqrt(MAX_RENDER_PIXELS / (width * height)),
      );
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      if (optics.prism > 0 && prism === undefined) {
        prism = createPrismPass(gl, quad);
      }
      const refract = optics.prism > 0 ? prism?.begin(w, h) : 0;
      const sceneScale = refract || 1;
      const clipEdge = 1 / sceneScale + 0.05;
      if (!refract) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
      }
      // biome-ignore lint/correctness/useHookAtTopLevel: Restore the card program after compositing.
      gl.useProgram(program);
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(locations.direction, direction);
      gl.uniform1f(locations.sceneScale, sceneScale);
      gl.uniform1f(locations.stretch, optics.stretch);
      gl.uniform1f(locations.fringe, optics.fringe);
      gl.uniform1f(locations.haze, optics.haze);
      const steps =
        Math.min(6.6, Math.max(3, width / 235 + 1.8)) / optics.spacing;
      const base = Math.min(0.216, (width / height) * 0.105);
      // Enlarge subjects around the focus point without making the exits taller.
      const cardHeight = (x: number) =>
        base * (depth(x) + (optics.centerHeight - 1) * Math.exp(-4 * x * x));
      const center = Math.floor(position);
      const limit = Math.ceil(steps * 1.25) + 1;
      // Choose a single nearest representative of each item on the ring.
      // Positions still wrap after a full lap, never twice in the same frame.
      const firstUniqueCard = Math.ceil(position - sources.length / 2);
      const first = Math.max(center - limit, firstUniqueCard);
      const last = Math.min(
        center + limit,
        firstUniqueCard + sources.length - 1,
      );
      for (let card = first; card <= last; card += 1) {
        const index = wrap(card, sources.length);
        const texture = textures.get(index);
        if (!texture) {
          continue;
        }
        const t = (card - position) / steps;
        const half = 0.437 / steps;
        const edge =
          Math.min(1, Math.max(0, (Math.abs(t) - 0.57) / 0.51)) ** 1.65;
        const expansion = edge * 0.028 * optics.stretch;
        const a = t - half - (t < 0 ? expansion : 0);
        const b = t + half + (t > 0 ? expansion : 0);
        let x1 = curve(a);
        let x2 = curve(b);
        const y1 = cardHeight(a);
        const y2 = cardHeight(b);
        const bank = Math.min(
          1,
          Math.max(0, (t * Math.sign(bend) + 0.3) / 0.85),
        );
        const swing =
          Math.abs(bend) *
          optics.fold *
          (0.24 + 0.76 * bank) *
          (0.48 + (0.65 * depth(t)) / depth(1.1));
        const projection = Math.max(0.035, Math.cos(Math.min(1.53, swing)));
        const closer = 1 + Math.min(0.32, swing * 0.15);
        if (bend > 0) {
          x2 = x1 + (x2 - x1) * projection;
        } else {
          x1 = x2 - (x2 - x1) * projection;
        }
        if (x2 < -clipEdge || x1 > clipEdge) {
          continue;
        }
        const foldedLeft = bend < 0 ? closer : 1;
        const foldedRight = bend > 0 ? closer : 1;
        gl.uniform3f(
          locations.leftEdge,
          x1,
          y1 * foldedLeft,
          1 / (depth(a) * foldedLeft),
        );
        gl.uniform3f(
          locations.rightEdge,
          x2,
          y2 * foldedRight,
          1 / (depth(b) * foldedRight),
        );
        gl.uniform2f(locations.crop, texture.cropX, texture.cropY);
        gl.uniform1f(locations.edge, edge);
        animateCard(index, prismTime);
        gl.bindTexture(gl.TEXTURE_2D, texture.texture);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (refract) {
        prism?.composite(prismTime, optics.prism);
      }
      return true;
    },
    initialFrameStatus(position: number) {
      if (settled.size === sources.length && textures.size === 0) {
        return "failed";
      }
      const center = Math.round(position);
      for (let offset = -2; offset <= 2; offset += 1) {
        if (!settled.has(wrap(center + offset, sources.length))) {
          return "pending";
        }
      }
      return "ready";
    },
  };
}
