/** Shared pane geometry. Callers supply a straight-alpha sampleScene in bottom-left UVs. */
export const PRISM_REFRACTION = `
struct PrismPane {
  float inset;
  float edgeShift;
  float aperture;
  float endFade;
};

vec4 prismRefraction(vec2 uv, float time, float strength, PrismPane pane) {
  float left = .115 + .051 * sin(11. * uv.y + time * .82) + .022 * cos(20. * uv.y - time * 1.22);
  float right = .896 + .044 * cos(10. * uv.y - time * .84) - .026 * sin(19. * uv.y + time * 1.09);
  float isRight = step(.5, uv.x);
  float centre = mix(left * pane.inset - pane.edgeShift, 1. - (1. - right) * pane.inset + pane.edgeShift, isRight);
  float dist = uv.x - centre;
  float span = (.058 + .028 * sin(19. * uv.y + time * .66) * sin(12. * uv.y - time)) * mix(.65, 1., pane.inset) * pane.aperture;
  span = max(span, .027 * (1. - pane.endFade));
  float lensDistance = dist / span;
  float inLens = exp(-lensDistance * lensDistance);
  float vertical = smoothstep(.08, .31, uv.y) * (1. - smoothstep(.71, .98, uv.y));
  float weight = inLens * mix(1., vertical, pane.endFade);
  vec2 normal = vec2(-lensDistance * mix(.38, 1., pane.aperture), .35 * sin(17. * uv.y + time + 3. * isRight));
  vec2 refracted = uv + normal * weight * .095 * strength;
  vec2 split = normal * weight * .043 * strength;
  vec4 original = sampleScene(uv);
  vec4 mid = sampleScene(refracted);
  vec4 longWave = sampleScene(refracted + split);
  vec4 shortWave = sampleScene(refracted - split);
  float alpha = max(mid.a, (longWave.a + shortWave.a) * .46);
  vec3 dispersed = vec3(longWave.r * longWave.a, mid.g * mid.a, shortWave.b * shortWave.a);
  vec3 body = mid.rgb * mid.a;
  vec4 warped = vec4(min(vec3(alpha), mix(body, dispersed, .74)), alpha);
  vec4 base = vec4(original.rgb * original.a, original.a);
  return mix(base, warped, smoothstep(.065, .66, weight) * min(1., strength));
}
`;
