import { HEIGHT, type Point, RADIUS, SEGMENTS } from "./glyphs";

export type RGB = [number, number, number];

const LAYERS = 8;
const FIELD_RANGE = 24;
const BEADS = 4;
const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const fieldVertex = `#version 300 es
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
uniform vec2 world;
out vec2 relativePoint;
flat out vec2 tangent;
flat out vec2 radii;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float inset = max(a.z, b.z) + ${FIELD_RANGE}.;
  vec2 p = mix(min(a.xy,b.xy) - inset, max(a.xy,b.xy) + inset, corner);
  relativePoint = p - a.xy;
  tangent = b.xy - a.xy;
  radii = vec2(a.z,b.z);
  gl_Position = vec4((p / world * 2. - 1.) * vec2(1.,-1.),0.,1.);
}`;

const fieldFragment = `#version 300 es
precision highp float;
in vec2 relativePoint;
flat in vec2 tangent, radii;
out vec4 field;
void main() {
  float along = clamp(dot(relativePoint,tangent) / max(dot(tangent,tangent),.001),0.,1.);
  float d = mix(radii.x,radii.y,along) - length(relativePoint - tangent * along);
  field = vec4(.5 + d / ${FIELD_RANGE * 2}.);
}`;

const glassFragment = `#version 300 es
precision highp float;
uniform highp sampler2DArray fields;
uniform vec2 viewport, world, fill;
uniform vec3 ink[${LAYERS}], beads[${LAYERS * BEADS}], floorTone;
uniform int glyphCount;
uniform float tubeRadius, clarity;
out vec4 pixel;

const vec2 key = vec2(-.61,-.792);
float fieldAt(vec2 p, int i) {
  vec2 uv = p / world;
  if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return -${FIELD_RANGE}.;
  return (texture(fields,vec3(uv.x,1.-uv.y,float(i))).r - .5) * ${FIELD_RANGE * 2}.;
}

vec2 surfaceSlope(vec2 p, int i) {
  const float stepSize = 1.05;
  vec2 slope = vec2(
    fieldAt(p - vec2(stepSize,0.),i) - fieldAt(p + vec2(stepSize,0.),i),
    fieldAt(p - vec2(0.,stepSize),i) - fieldAt(p + vec2(0.,stepSize),i)
  );
  return slope / max(length(slope), 1.55);
}

vec4 shadeFloor(vec2 p) {
  vec3 shade = floorTone;
  float opacity = 0.;
  float dark = 1. - smoothstep(.18,.65,dot(floorTone,vec3(.2126,.7152,.0722)));
  vec2 shadowOffset = vec2(4.,8.) - fill * 3.;
  for (int i = 0; i < ${LAYERS}; i++) {
    if (i >= glyphCount) break;
    float shadow = smoothstep(-16.,6.,fieldAt(p - shadowOffset,i));
    float focused = smoothstep(-4.,5.,fieldAt(p - 1.9 * shadowOffset,i));
    float reach = smoothstep(-13.,-2.,fieldAt(p,i));
    float spill = max(shadow * .36, focused * reach * .29);
    vec3 dye = mix(floorTone * (.35 + ink[i] * .64), ink[i] * .58, dark);
    shade = mix(shade,dye,spill);
    opacity = opacity + (1.-opacity) * spill;
  }
  return vec4(shade,opacity);
}

vec3 beadRelief(vec3 body, vec2 p, int i) {
  for (int j = 0; j < ${BEADS}; j++) {
    vec3 spot = beads[${BEADS} * i + j];
    vec2 q = (p - spot.xy) / spot.z;
    float r = length(q);
    float seal = (1.-smoothstep(.88,1.12,r)) * smoothstep(.25,.78,r);
    float glint = 1.-smoothstep(.13,.41,length(q - key * .43));
    float spill = 1.-smoothstep(.10,.43,length(q - fill * .44));
    body *= 1. - seal * .47;
    body = mix(body,vec3(1.),glint * .77 + spill * .14);
  }
  return body;
}

vec3 transmission(vec3 under, vec2 p, float depth, vec2 slope, int i) {
  vec3 dye = ink[i];
  float u = 1. - clamp(depth / tubeRadius,0.,1.);
  float crown = sqrt(max(1.-u*u,0.));
  vec3 n = normalize(vec3(slope * u,crown + .001));
  vec3 absorption = -log(max(dye,vec3(.035)));
  float rayLength = .22 + 1.15 * crown + .98 * pow(u,3.);
  vec3 filtered = under * exp(-absorption * rayLength);
  vec3 pigment = dye * (.69 + .29 * crown);
  float haze = mix(.94,.49,clarity) * smoothstep(.04,.91,crown);
  vec3 body = mix(filtered,pigment,haze);

  float keySide = dot(slope,key);
  float shoulder = 1.-smoothstep(.33,1.14,abs(depth - tubeRadius * .19));
  float specular = shoulder * smoothstep(.66,.93,keySide);
  vec3 softHalf = normalize(vec3(key * .45,.88));
  float softSpecular = .14 * pow(max(dot(n,softHalf),0.),13.);
  body += (1.-body) * min(vec3(.94),vec3(.92 * specular + softSpecular));
  float scatter = .27 * pow(max(dot(slope,fill),0.),2.) *
    exp(-pow((depth - .42 * tubeRadius) / (.22 * tubeRadius),2.));
  body += (1.-body) * mix(dye,vec3(1.),.14) * scatter;
  return beadRelief(body,p,i);
}

vec3 viewUnder(vec2 p, int upper, float aa) {
  vec3 result = shadeFloor(p).rgb;
  for (int i = 0; i < ${LAYERS}; i++) {
    if (i >= upper) break;
    float d = fieldAt(p,i);
    if (d < -aa) continue;
    result = mix(result,transmission(result,p,d,surfaceSlope(p,i),i),smoothstep(-aa,aa,d));
  }
  return result;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / viewport.x,1.-gl_FragCoord.y / viewport.y) * world;
  vec4 ground = shadeFloor(p);
  vec3 color = ground.rgb;
  float alpha = ground.a;
  float aa = max(.32,world.x / viewport.x * .72);
  for (int i = 0; i < ${LAYERS}; i++) {
    if (i >= glyphCount) break;
    float depth = fieldAt(p,i);
    if (depth <= -aa) continue;
    vec2 slope = surfaceSlope(p,i);
    float shoulder = 1. - clamp(depth / tubeRadius,0.,1.);
    vec2 focalPoint = p - slope * shoulder * tubeRadius * .64;
    float coverage = smoothstep(-aa,aa,depth);
    color = mix(color,transmission(viewUnder(focalPoint,i,aa),p,depth,slope,i),coverage);
    alpha += coverage * (1.-alpha);
  }
  if (alpha < .001) discard;
  // Recover the overlay's premultiplied value so the real dotted stage
  // remains visible through the penumbra rather than getting painted over.
  pixel = vec4(max(color - floorTone * (1.-alpha),vec3(0.)),alpha);
}`;

export interface GelLayer {
  anchor: Point;
  count: number;
  pose: Float32Array;
  pull: Point;
  revision: number;
  segments: Float32Array;
  tint: RGB;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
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
}

function link(
  gl: WebGL2RenderingContext,
  vertSource: string,
  fragSource: string,
) {
  const vert = compile(gl, gl.VERTEX_SHADER, vertSource);
  const frag = compile(gl, gl.FRAGMENT_SHADER, fragSource);
  const program = gl.createProgram();
  if (vert && frag && program) {
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
  }
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!(program && gl.getProgramParameter(program, gl.LINK_STATUS))) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function packLayer(layer: GelLayer, data: Float32Array, radius: number) {
  const travel = Math.hypot(layer.pull.x, layer.pull.y);
  for (let i = 0; i < layer.count * 2; i++) {
    const x = layer.pose[i * 2];
    const y = layer.pose[i * 2 + 1];
    const ox = layer.segments[i * 2] - layer.anchor.x;
    const oy = layer.segments[i * 2 + 1] - layer.anchor.y;
    const lengthwise =
      travel > 0.05 ? (ox * layer.pull.x + oy * layer.pull.y) / travel : 0;
    const flex = Math.exp(-(ox * ox + oy * oy) / 720);
    const swell = Math.max(
      -0.27,
      Math.min(0.19, travel * flex * (lengthwise * 0.000_92 - 0.0028)),
    );
    data.set([x, y, radius * (1 + swell)], i * 3);
  }
}

export function createMaterial(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    return null;
  }
  const field = link(gl, fieldVertex, fieldFragment);
  const glass = link(gl, vertex, glassFragment);
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  const framebuffer = gl.createFramebuffer();
  const texture = gl.createTexture();
  const destroy = () => {
    gl.deleteProgram(field);
    gl.deleteProgram(glass);
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
  };
  if (!(field && glass && vao && buffer && framebuffer && texture)) {
    destroy();
    return null;
  }
  const fieldWorld = gl.getUniformLocation(field, "world");
  const names = [
    "world",
    "viewport",
    "fill",
    "ink[0]",
    "beads[0]",
    "floorTone",
    "glyphCount",
    "tubeRadius",
    "fields",
    "clarity",
  ] as const;
  const [
    world,
    viewport,
    fill,
    ink,
    beads,
    floorTone,
    glyphCount,
    tubeRadius,
    sampler,
    clarity,
  ] = names.map((name) => gl.getUniformLocation(glass, name));
  const inks = new Float32Array(LAYERS * 3);
  const bubbles = new Float32Array(LAYERS * BEADS * 3);
  const geometry = new Float32Array(SEGMENTS * 6);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const index of [0, 1]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, gl.FLOAT, false, 24, index * 12);
    gl.vertexAttribDivisor(index, 1);
  }
  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let textureWidth = 0;
  let textureHeight = 0;
  const cachedRevisions = new Int32Array(LAYERS).fill(-1);
  let cachedRadius = 0;

  return {
    destroy,
    draw(
      layers: GelLayer[],
      width: number,
      thickness: number,
      light: Point,
      paper: RGB,
      transparency: number,
    ) {
      const fieldWidth = Math.min(
        780,
        Math.max(Math.ceil(width * 1.18), canvas.width),
      );
      const fieldHeight = Math.max(
        1,
        Math.round((fieldWidth * HEIGHT) / width),
      );
      const count = Math.min(layers.length, LAYERS);
      const radius = RADIUS * thickness;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      if (fieldWidth !== textureWidth || fieldHeight !== textureHeight) {
        gl.texImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          gl.R8,
          fieldWidth,
          fieldHeight,
          LAYERS,
          0,
          gl.RED,
          gl.UNSIGNED_BYTE,
          null,
        );
        textureWidth = fieldWidth;
        textureHeight = fieldHeight;
        cachedRevisions.fill(-1);
      }
      if (radius !== cachedRadius) {
        cachedRevisions.fill(-1);
        cachedRadius = radius;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, fieldWidth, fieldHeight);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.disable(gl.DITHER);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL binding, not a React Hook.
      gl.useProgram(field);
      gl.uniform2f(fieldWorld, width, HEIGHT);
      for (let i = 0; i < count; i++) {
        const layer = layers[i];
        inks.set(layer.tint, i * 3);
        if (cachedRevisions[i] === layer.revision) {
          continue;
        }
        gl.framebufferTextureLayer(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          texture,
          0,
          i,
        );
        if (
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE
        ) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          return false;
        }
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        packLayer(layer, geometry, radius);
        gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, layer.count);
        cachedRevisions[i] = layer.revision;

        for (let j = 0; j < BEADS; j++) {
          const index = Math.floor(((j + 0.63) / 4.65) * layer.count) * 4;
          const p = layer.pose;
          bubbles.set(
            [
              p[index] + (j % 2 ? 2.3 : -2.05) * thickness,
              p[index + 1] + (j % 2 ? -0.6 : 1.65) * thickness,
              (0.73 + (j % 3) * 0.28) * thickness,
            ],
            (i * BEADS + j) * 3,
          );
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL binding, not a React Hook.
      gl.useProgram(glass);
      gl.uniform2f(world, width, HEIGHT);
      gl.uniform2f(viewport, canvas.width, canvas.height);
      gl.uniform2f(fill, light.x, light.y);
      gl.uniform3fv(floorTone, paper);
      gl.uniform3fv(ink, inks);
      gl.uniform3fv(beads, bubbles);
      gl.uniform1i(glyphCount, count);
      gl.uniform1f(tubeRadius, radius);
      gl.uniform1i(sampler, 0);
      gl.uniform1f(clarity, transparency);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}
