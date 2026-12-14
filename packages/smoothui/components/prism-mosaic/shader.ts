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

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  float left = .115 + .051 * sin(11. * uv.y + time * .82) + .022 * cos(20. * uv.y - time * 1.22);
  float right = .896 + .044 * cos(10. * uv.y - time * .84) - .026 * sin(19. * uv.y + time * 1.09);
  float isRight = step(.5, uv.x);
  float dist = uv.x - mix(left, right, isRight);
  float span = .058 + .028 * sin(19. * uv.y + time * .66) * sin(12. * uv.y - time);
  float inLens = exp(-pow(dist / span, 2.));
  float vertical = smoothstep(.08, .31, uv.y) * (1. - smoothstep(.71, .98, uv.y));
  float weight = inLens * vertical;
  vec2 normal = vec2(-dist / span, .35 * sin(17. * uv.y + time + 3. * isRight));
  vec2 refracted = uv + normal * weight * .095;
  vec2 split = normal * weight * .043;
  vec4 original = sampleScene(uv);
  vec4 mid = sampleScene(refracted);
  vec4 longWave = sampleScene(refracted + split);
  vec4 shortWave = sampleScene(refracted - split);
  float alpha = max(mid.a, (longWave.a + shortWave.a) * .46);
  vec3 dispersed = vec3(longWave.r * longWave.a, mid.g * mid.a, shortWave.b * shortWave.a);
  vec3 body = mid.rgb * mid.a;
  vec4 warped = vec4(min(vec3(alpha), mix(body, dispersed, .74)), alpha);
  vec4 base = vec4(original.rgb * original.a, original.a);
  vec4 outPixel = mix(base, warped, smoothstep(.065, .66, weight));
  color = outPixel;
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
        scene
      );
    },
  };
}
