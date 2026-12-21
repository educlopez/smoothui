import { PRISM_REFRACTION } from "../../lib/prism-refraction";

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform sampler2D scene;
uniform float time;
out vec4 color;

vec4 sampleScene(vec2 uv) {
  return texture(scene, vec2(uv.x, 1. - uv.y));
}

${PRISM_REFRACTION}

void main() {
  color = prismRefraction(gl_FragCoord.xy / size, time, 1., PrismPane(1., 0., 1., 1.));
}`;

function makeShader(gl: WebGL2RenderingContext, type: number, source: string) {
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

export function prismProgram(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
    premultipliedAlpha: true,
  });
  if (!gl) {
    return null;
  }
  const program = gl.createProgram();
  const vertex = makeShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = makeShader(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!(program && vertex && fragment)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const texture = gl.createTexture();
  if (!(texture && gl.getProgramParameter(program, gl.LINK_STATUS))) {
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }
  // biome-ignore lint/correctness/useHookAtTopLevel: This is the WebGL program binding method.
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const size = gl.getUniformLocation(program, "size");
  const seconds = gl.getUniformLocation(program, "time");

  return {
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
    render(time: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(seconds, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    upload(scene: HTMLCanvasElement) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        scene,
      );
    },
  };
}
