import { PRISM_REFRACTION } from "../../lib/prism-refraction";
import { createProgram } from "./program";

const VERTEX = `
precision highp float;
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform sampler2D scene;
uniform float time;
uniform float strength;
uniform float sceneScale;

vec4 sampleScene(vec2 uv) {
  vec4 pixel = texture2D(scene, vec2(.5 + (uv.x - .5) * sceneScale, uv.y));
  return vec4(pixel.rgb / max(pixel.a, .0001), pixel.a);
}

${PRISM_REFRACTION}

void main() {
  gl_FragColor = prismRefraction(gl_FragCoord.xy / size, time, strength, PrismPane(.23, .033, .73, 0.));
}
`;

export function createPrismPass(gl: WebGLRenderingContext, quad: WebGLBuffer) {
  const program = createProgram(gl, VERTEX, FRAGMENT);
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  const dispose = () => {
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };

  if (!(program && texture && framebuffer)) {
    dispose();
    return null;
  }

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const corner = gl.getAttribLocation(program, "corner");
  const size = gl.getUniformLocation(program, "size");
  const time = gl.getUniformLocation(program, "time");
  const strength = gl.getUniformLocation(program, "strength");
  const sceneScale = gl.getUniformLocation(program, "sceneScale");
  const textureLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  let w = 0;
  let h = 0;
  let complete = false;
  let paddedWidth = 0;

  return {
    begin(width: number, height: number) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      if (width !== w || height !== h) {
        w = width;
        h = height;
        // Refraction may pull artwork in from outside the visible viewport.
        const margin = Math.max(
          0,
          Math.min(Math.ceil(w * 0.07), Math.floor((textureLimit - w) / 2)),
        );
        paddedWidth = w + margin * 2;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          paddedWidth,
          h,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null,
        );
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D,
          texture,
          0,
        );
        complete =
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      }
      if (!complete) {
        return 0;
      }
      gl.viewport(0, 0, paddedWidth, h);
      return w / paddedWidth;
    },
    composite(phase: number, amount: number) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      // biome-ignore lint/correctness/useHookAtTopLevel: This binds the full-screen WebGL pass.
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, phase);
      gl.uniform1f(strength, amount);
      gl.uniform1f(sceneScale, w / paddedWidth);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose,
  };
}
