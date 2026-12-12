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
export const noise = `
vec3 noise3D(vec3 p){
 vec3 f=fract(p);
 vec3 q=floor(p)+f*f*(3.-2.*f);
 return texture(waves,(q+.5)/32.).rgb-.5;
}
`;
export const air =
  noise +
  `
vec4 shade(vec2 uv,float d,float strength){
 vec3 glow=vec3(0.);
 float trans=1.;
 for(int i=0;i<18;i++){
  float z=float(i)/18.-.5;
  float slip=uv.x-t*.28;
  float altitude=d+.068*strength*sin(5.*slip+z*4.);
  vec3 p=vec3(slip*2.,altitude*6.,z*2.);
  vec3 warp=noise3D(p*1.6+vec3(0.,0.,.24*t));
  vec3 q=p+.25*warp+.07*noise3D(p*5.7-.19*t);
  q*=vec3(1.6,1.9,2.);
  float cloud=.5+.69*noise3D(q).r+.31*noise3D(q*2.3).g;
  float density=smoothstep(.35,.91,cloud);
  float veil=exp2(-abs(altitude+warp.y*.05+z*.13)*65.);
  float alpha=smoothstep(-.09,.04,altitude+.04*warp.x)*(.014+.24*density*density)+.22*veil;
  glow+=trans*alpha*mix(vec3(.12,.08,.28),vec3(.90,.84,1.21),density)*(.54+veil);
  trans*=1.-alpha;
 }
 for(int j=0;j<10;j++){
  float n=float(j);
  float phase=uv.x*4.-t*1.24+n*.25;
  float ribbon=d+.078*sin(phase)+.03*cos(phase*1.58+n)-n*.011;
  float shine=exp2(-abs(ribbon)*320.)*pow(.5+.5*sin(phase-t+n),3.);
  glow+=shine*.68;
  trans*=1.-shine;
 }
 return vec4(glow,1.-trans);
}
`;
export const earth =
  noise +
  `
vec4 shade(vec2 uv,float d,float strength){
 vec3 p=vec3(uv*1.75,t*.026);
 vec3 strata=noise3D(p*4.);
 float vein=.72*noise3D(p*8.).r+.48*noise3D(p*23.).r;
 float speck=noise3D(p*55.).r;
 float grit=mix(speck,noise3D(p*147.).r,.55);
 float height=d+strength*(.21*noise3D(vec3(p.x*2.,.5,p.z)).x+.047*strata.y+.016*vein);
 float layer=height*9.+vein*.45;
 float ledge=fract(layer);
 float fissure=smoothstep(.02,.23,ledge);
 float rock=.047*fissure+.024*vein+.006*speck;
 vec3 n=normalize(vec3(-dFdx(rock),-dFdy(rock),aa));
 float sun=max(0.,dot(n,normalize(vec3(-.43,.83,.47))));
 float moss=smoothstep(-.035,.16,strata.z*.48+.26*speck+.15*grit-height*.82);
 float dust=.77+.40*vein+.39*speck+.48*grit;
 vec3 pigment=mix(vec3(.12,.072,.036),vec3(.33,.21,.115),hash(vec2(floor(layer),17.)));
 vec3 color=mix(pigment,vec3(.16,.27,.043),moss)*dust*(.19+sun)*(.31+.69*fissure);
 color+=vec3(.41,.37,.19)*exp2(-abs(height)*140.);
 return vec4(color,smoothstep(-aa,aa,height));
}
`;
