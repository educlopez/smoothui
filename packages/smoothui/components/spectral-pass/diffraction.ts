/** A laminated print stock: broad spectral dispersion and a second, fine
 * holographic grating recorded into two different directions of the laminate.
 * The white crest is reflected light rather than a uniform tint over the card.
 */
export const spectralDiffraction = `
float sq(float a){ return a*a; }
vec3 wavelength(float w) {
  return vec3(
    exp(-sq((w-.78)*5.)),
    exp(-sq((w-.48)*5.)),
    exp(-sq((w-.20)*5.))
  );
}
vec3 paint(vec2 uv) {
  vec2 p = uv - .5;
  float aspect = size.x / max(size.y, 1.);
  p.x *= aspect;
  vec2 light = vec2(pointer.x * aspect, pointer.y);
  float sweep = p.x * .82 + p.y * .37 - light.x * .83 + light.y * .72;
  float contour = noise(uv * vec2(7.5, 5.)) - .5;
  float w = fract(sweep * .92 + .55 + contour * .13);
  vec3 chroma = wavelength(w);
  vec3 coat = mix(vec3(.985, .970, .944), mix(vec3(.59), chroma, .68), .18 + .12 * abs(light.x + light.y));
  // Offset, crossed grooves catch light independently as the surface tilts.
  float field = p.x * .76 - p.y * .57 + .024 * sin(p.x * 17. + p.y * 12.);
  float grooves = abs(sin(field * 71. + contour * .53));
  float crosscut = abs(sin((p.x * .57 + p.y * .91) * 112. + contour * .91));
  float ridge = pow(grooves, 9.) * (.48 + .52 * crosscut);
  float pass = exp(-sq((sweep - .09) * 7.5));
  float ghost = exp(-sq((sweep + .21 + p.y * .14) * 9.));
  float hit = exp(-sq((p.x - light.x * .7) * 1.65) - sq((p.y - light.y * .5) * 2.4));
  vec3 split = wavelength(fract(w * 1.33 + .14 + ridge * .19));
  coat = mix(coat, split, .54 * pass * hit);
  coat = mix(coat, wavelength(fract(w + .37)), .30 * ghost);
  coat += vec3(.34) * ridge * (.18 + .82 * pass) * hit;
  coat = mix(coat, vec3(1., .983, .939), .73 * exp(-sq((sweep - .07) * 38.)) * hit);
  float rimDistance = min(min(uv.x, 1.-uv.x), min(uv.y, 1.-uv.y));
  coat = mix(coat, mix(chroma, vec3(1.), .52), exp(-rimDistance * 82.) * .62);
  return coat;
}
`;
