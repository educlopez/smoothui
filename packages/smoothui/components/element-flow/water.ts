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
export const water = `  vec4 sampleWave(vec3 p) {
    return texture(waves, p) * 2.0 - 1.0;
  }
  mat3 flow(vec3 p) {
    float a = 0.59 * p.y + 0.23 * t;
    float c = cos(a), s = sin(a);
    return mat3(c, -0.24, s, 0., 1.07, 0., -s, 0., c);
  }
  vec3 gradient(vec3 p, mat3 basis, vec3 g) {
    vec3 n = g * basis;
    n.y += 0.59 * dot(n.xz, vec2(-p.z,p.x));
    return n;
  }  vec3 studio(vec3 r) {
    float key = abs(dot(r,vec3(-0.30,0.93,0.21))-0.54);
    float edge = abs(dot(r,vec3(0.83,0.42,-0.36))+0.61);
    float floorLight = abs(r.y + 0.74 - 0.18*r.x);
    vec3 radiance = vec3(0.014,0.10,0.21) * (0.6 + 0.5*r.y);
    radiance += vec3(0.47,0.85,1.0) * (1.8*exp2(-13.*key)+27.*exp2(-91.*key));
    radiance += vec3(0.38,0.78,1.0) * (1.9*exp2(-12.*edge)+24.*exp2(-117.*edge));
    radiance += vec3(0.14,0.58,1.0) * 12.0 * exp2(-34.*floorLight);
    radiance += vec3(38.,48.,55.) * exp2(58.*(dot(r,vec3(.76,.60,.25))-1.0));
    return radiance;
  }


float crest(float x,float z){
 vec3 p=vec3(x,z,.1);
 vec3 q=flow(p)*p;
 vec4 a=sampleWave(q*.143+vec3(0.,.035*t,.009*t));
 vec4 b=sampleWave(q*.286+vec3(.13,-.05*t,.25));
 vec4 c=sampleWave(q*.558+vec3(.62,.02,-.094*t));
 vec4 d=sampleWave(q*1.124+vec3(-.15*t,-.04*t,.6));
 return dot(vec4(a.w,b.w,c.w,d.w),vec4(.115,.062,.025,.01))+.028*sin(3.9*x+t+z);
}
vec3 slope(vec3 p){
 mat3 basis=flow(p);
 vec3 q=basis*p;
 vec3 g=sampleWave(q*.143+vec3(0.,.035*t,.009*t)).xyz*.61;
 g+=sampleWave(q*.286+vec3(.13,-.05*t,.25)).xyz*.44;
 g+=sampleWave(q*.558+vec3(.62,.02,-.094*t)).xyz*.32;
 g+=sampleWave(q*1.124+vec3(-.15*t,-.04*t,.6)).xyz*.19;
 g+=sampleWave(q*2.15+vec3(0.,.16*t,.23)).xyz*.13;
 return gradient(p,basis,g);
}
// A slab with a displaced free surface, not a radial intersection. Distances
// are in control heights. The two sides of the lip share the volume.
vec4 shade(vec2 p,float d,float strength){
 float x=p.x*1.62;
 float front=d+strength*crest(x,.0);
 float back=d+strength*(.037+crest(x,.47));
 float top=max(front,back);
 float film=exp2(-abs(front)*24.);
 float thickness=clamp(.24+max(front,0.)*2.,.18,1.35);
 vec3 pos=vec3(x,1.2*p.y,.17);
 vec3 g=slope(pos);
 vec3 normal=normalize(vec3(-g.x,.15-g.y+film*.85,1.+g.z*.22));
 vec3 i=normalize(vec3(.12*(vUv.x-.5),-.13,-1.));
 vec3 N=faceforward(normal,i,normal);
 float facing=clamp(dot(-i,N),0.,1.);
 float fresnel=.022+.978*pow(1.-facing,5.);
 vec3 reflected=studio(reflect(i,N));
 vec3 ray=refract(i,N,.75019);
 float depth=thickness/max(.25,-ray.z);
 vec3 bend=slope(pos+ray*depth);
 vec3 rear=normalize(vec3(-bend.xy*1.4,-1.));
    float exitCos = max(0.,dot(ray,rear));
    float critical = exitCos * exitCos - 0.437;
    vec3 outRay = refract(ray,-rear,1.333);
    if (critical < 0.) outRay = reflect(ray,rear);
    float transmission = smoothstep(-0.03,0.08,critical);
    float light = dot(outRay,vec3(.44,-.43,-.787));
    float focus = exp2(9.0*(light-1.0));
    float caustic = exp2(-42.0*abs(critical));
    float band = abs(dot(outRay,vec3(.52,-.82,.22))-.17);
    vec3 backlight = vec3(.003,.014,.046) + vec3(.022,.49,1.28)*focus;
    backlight += vec3(.092,.73,1.37) * (exp2(-8.*band) + 3.2*exp2(-78.*band));
    backlight *= .2 + .8 * transmission;
    backlight += vec3(.15,1.08,1.85) * caustic;


 vec3 absorption=exp(-vec3(1.84,.625,.36)*depth);
 vec3 color=mix(backlight*absorption+vec3(.0005,.005,.021),reflected,fresnel);
 vec3 sheet=normalize(vec3(-g.x,.7-g.y,.53+g.z));
 vec3 sky=studio(reflect(i,sheet))*.39+vec3(.01,.14,.24);
 color=mix(sky,color,smoothstep(-aa,aa,front));
 color+=vec3(.36,.86,1.)*(.46*exp2(-abs(front)*175.)+.21*exp2(-abs(top)*226.));
 float alpha=smoothstep(-aa,aa,top);
 // Tiny pinprick reflections on droplets lifted by the same crest.
 float cell=floor(x*14.);
 float seed=hash(vec2(cell,7.));
 float age=fract(seed*11.+t*(.33+.52*seed));
 float rise=4.*age*(1.-age)*strength;
 float r=length(vec2((fract(x*14.)-.5)*.045,front+rise*.09*seed));
 float drop=(1.-smoothstep(.004*rise,.004*rise+aa,r))*rise*step(.61,seed);
 color+=drop*vec3(.51,1.4,1.8);
 return vec4(color,max(alpha,drop));
}
`;
