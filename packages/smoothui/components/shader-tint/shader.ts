export const VERTEX = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * A soft light whose three colors swirl slowly around its center. It draws
 * two layers:
 * - blend (uGlow 0): on top of everything, with lighten or darken. Away from
 *   the light it is the neutral color of that mode (black or white), so only
 *   the dark marks and names take the color.
 * - glow (uGlow 1): under the tiles with normal blending, so the light also
 *   shows on the dock around the opaque tiles.
 */
export const FRAGMENT = `
precision mediump float;

uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uTime;
uniform float uDark;
uniform float uGlow;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;

const float TAU = 6.2831853;

vec3 swirl(float k) {
  k = fract(k) * 3.0;
  return k < 1.0 ? mix(uA, uB, k) : k < 2.0 ? mix(uB, uC, k - 1.0) : mix(uC, uA, k - 2.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 d = (px - uCenter) / uRadius;
  d.y *= 1.25;
  float r = length(d);
  float angle = atan(d.y, d.x) / TAU;
  float wobble = 0.06 * sin(angle * TAU * 3.0 + uTime * 1.3);
  float mask = exp(-pow(r * (1.0 + wobble), 2.0) * 1.6);
  vec3 color = swirl(angle + uTime * 0.12 + r * 0.35);

  if (uGlow > 0.5) {
    float alpha = min(1.0, mask * 1.2);
    gl_FragColor = vec4(color * alpha, alpha);
    return;
  }
  vec3 onLight = color * mask;
  vec3 onDark = mix(vec3(1.0), color, mask);
  gl_FragColor = vec4(mix(onLight, onDark, uDark), 1.0);
}
`;
