/*!
 * Adapted from TheOrcDev/4elements, apps/astra-6.3-max, 8a8064c8a951e30bb7f8f947e748db74b19308d0
 * https://github.com/TheOrcDev/4elements
 * MIT License
 *
 * Copyright (c) 2026 ElementBench contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
export const fire = `
vec4 shade(vec2 uv,float d,float strength){
 const float stepSize=.032;
 vec3 p=vec3(uv.x*2.9,-d*3.1,.496);
 vec3 light=vec3(0.);
 float visibility=1.,previous=0.,previousValue=0.;
 for(int i=0;i<32;i++){
      // Successive eddies advect at different speeds, stretching in the plume.
      vec3 flow = p * vec3(0.225, 0.154, 0.225) + vec3(0.024, -0.128, -0.015) * t;
      vec4 eddy = texture(waves, flow) - 0.5;
      vec3 q = p + eddy.xyz * vec3(0.61, 0.74, 0.61);
      vec4 curl = texture(waves, q * vec3(0.44, 0.22, 0.44) + vec3(0.0, -0.274, 0.032) * t) - 0.5;
      q += curl.xyz * 0.22;
      vec4 wisps = texture(waves, q * vec3(1.54, 0.86, 1.54) + vec3(-0.024, -0.913, 0.0) * t) - 0.5;

      float fuel=.025-p.y-1.42*p.z*p.z+(eddy.w*.91+curl.w*.72+wisps.w*.28)*strength;
      float density = smoothstep(-0.02, 0.13, fuel);
      // Integrate a thin luminous sheet across the interval between samples.
      // A point sample here would flicker whenever a flame crossed a step.
      float flame = curl.x + eddy.x * 0.63 + wisps.z * 0.22;
      float width = 0.028;
      float value = flame * inversesqrt(flame * flame + width * width);
      float sheet = abs(value - previousValue) * width / max(0.00001, abs(flame - previous));
      previousValue = value;
      previous = flame;
      float heat = clamp(fuel * 2.45 + 0.04 + sheet * 0.70 + wisps.x * 0.51, 0.0, 1.0);
      vec3 color = vec3(1.95 * heat + 0.26, 0.37 * heat * heat, 0.011 * heat * heat * heat);
      float alpha = min(1.0, density * stepSize * 5.2);

      float center=smoothstep(.03,.85,fuel);
      color+=vec3(.9,.6,.056)*center;
      light+=visibility*alpha*color*(.045+sheet*4.8+center*.72);
      visibility*=1.-alpha;
      if(visibility<.008)break;
      p.z-=stepSize;
 }
 vec2 grid=uv*vec2(23.,10.)-vec2(.34*sin(t*2.+uv.y*8.),t*1.55);
 vec2 id=floor(grid);
 vec2 shift=vec2(hash(id),hash(id+17.))*.74+.13;
 float ember=exp2(-length((fract(grid)-shift)*vec2(1.,.86))*34.)*step(.74,hash(id+3.));
 light+=vec3(5.,1.24,.07)*ember;
 return vec4(light,max(1.-visibility,ember));
}
`;
