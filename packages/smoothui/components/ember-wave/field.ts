// Coordinates are in viewport heights, with the lamp at (0, 0).
const field = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 brand;
uniform vec3 surface;
uniform bool blendWithPage;
uniform vec2 cursor;
uniform float time;
uniform float lamp;
uniform vec3 pulses[8];
uniform int count;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float bell(float x) { return exp(-x*x); }
float ageAt(float radius, float start) {
  // A fast pressure front that slows down as it approaches its maximum range.
  return time-start+.70*log(max(.015,1.-radius/.95));
}
float beam(vec2 p) {
  float a=(p.x-lamp*(.1+p.y))/(.47+p.y);
  float rays=.5+.23*sin(71.*a+sin(time*.61)+1.2*sin(39.*a))
    +.15*cos(123.*a-.4*time)+.12*sin(205.*a+time*.22);
  return bell(a*4.25)*(.67+.57*rays);
}
`;

export const screen = `#version 300 es
void main(){
  vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(p,0.,1.);
}`;

export const haze =
  field +
  `
out vec4 color;
float noise(vec2 p){
  vec2 cell=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
             mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x-size.x*.5,size.y-gl_FragCoord.y)/size.y;
  vec2 warp=vec2(0.);
  float light=0.;
  for(int i=0;i<count;i++){
    vec2 delta=p-pulses[i].xy;
    float r=max(length(delta),.0001);
    float wave=bell(ageAt(r,pulses[i].z)/.075)*exp(-r/.38);
    warp+=delta/r*wave;
    light+=wave;
  }
  vec2 q=p-warp*.023;
  float y=max(0.,q.y);
  vec2 uv=q*vec2(11.,8.)-vec2(time*.03,time*.09);
  float fog=noise(uv)+.53*noise(uv*2.7+time*.07)+.23*noise(uv*7.);
  float x=q.x-lamp*(y+.1);
  float cone=beam(q)*bell(y/.258)*(.73+.34*fog);
  float halo=bell(x/.302)*bell(y/.27);
  float core=bell(x/.061)*bell(y/.205);
  float tail=bell(x/.13)*bell((y-.34)/.32);
  float energy=.48*cone+.28*halo+.23*core+.11*tail;
  energy*=1.-.72*smoothstep(.22,.39,y);
  energy+=.04*bell(x/.11)*bell((y-.39)/.23)*fog;
  energy+=.048*bell(x/.34)*bell((y-.66)/.078);
  vec3 glow=mix(brand*brand,brand,clamp(energy,0.,1.))*energy;
  glow+=brand*brand*.023*bell(y/.51);
  light=min(light,1.35);
  glow=(glow*(1.+.74*light)+light*brand*.054)*(1.-smoothstep(.55,1.,y));
  float grain=hash(gl_FragCoord.xy)-.5;
  vec3 dark=vec3(.032,.032,.042)+glow+grain*(.008+.06*energy);
  float veil=(energy*(.46+.33*light)+light*.046)*(1.-smoothstep(.64,1.,y));
  float opacity=clamp(veil+grain*energy*.065,0.,.74);
  color=blendWithPage ? vec4(brand*opacity,opacity) : vec4(dark,1.);
}`;

export const sparks =
  field +
  `
out vec2 local;
out vec3 tint;
out float particleAlpha;
void main(){
  float id=float(gl_InstanceID);
  float seed=hash(vec2(id,3.));
  float depth=hash(vec2(id,6.));
  float bright=hash(vec2(id,8.));
  float cycle=fract(hash(vec2(id,2.))+time*(.016+.028*depth));
  float y=cycle*.91-.038;
  float spread=.13+.21*y;
  float x=(hash(vec2(id,1.))+hash(vec2(id,4.))+seed-1.5)*spread*2.;
  if(depth<.24) x=(seed-.5)*size.x/size.y;
  vec2 p=vec2(x,y)+.016*vec2(sin(id+time*.5+y*16.),cos(id*3.+time*.31+x*10.));
  vec2 nearMouse=p-cursor;
  p+=nearMouse*.38*bell(length(nearMouse)/.074);
  vec2 velocity=vec2(x*.065,.04)*depth;
  float flash=0.;
  vec2 drift=vec2(0.);
  for(int i=0;i<count;i++){
    vec2 delta=p-pulses[i].xy;
    float r=max(.0001,length(delta));
    float t=ageAt(r,pulses[i].z);
    if(t<0.)continue;
    float w=3.+2.2*depth;
    vec2 force=delta/r*(.095+.14*seed)*exp(-r/.32-2.5*t);
    drift+=force*sin(t*w);
    velocity+=force*(w*cos(t*w)-2.5*sin(t*w));
    flash+=exp(-t*5.5-r/.45);
  }
  p+=drift;
  float intensity=beam(p)*bell((p.y-.09)/.18)+.21*bell(p.x/.29)*bell(p.y/.27);
  intensity+=.12*bell(p.x/.18)+.023;
  intensity+=.067*bell((p.y-.68)/.055)*bell(p.x/.16);
  intensity+=min(flash,1.25)*.52;
  float twinkle=.74+.26*sin(id+time*(1.+seed*2.));
  float radius=(.00072+.00165*depth*depth+.0033*pow(bright,18.));
  float stretch=min(.032,length(velocity)*.023);
  vec2 axis=velocity/max(.00001,length(velocity));
  local=vec2((gl_VertexID&1)==0?-1.:1.,gl_VertexID<2?-1.:1.);
  p+=axis*local.x*(radius+stretch)+vec2(-axis.y,axis.x)*local.y*radius;
  float a=(.039+.42*pow(bright,5.))*intensity*twinkle*(1.-smoothstep(.56,.85,p.y));
  particleAlpha=blendWithPage ? a*1.35/(1.+stretch*110.) : 0.;
  tint=blendWithPage
    ? mix(brand, surface, seed*.18)*particleAlpha
    : mix(brand,vec3(1.),seed*seed*.87)*a/(1.+stretch*110.);
  gl_Position=vec4(p.x*2.*size.y/size.x,1.-2.*p.y,0.,1.);
}`;

export const dust = `#version 300 es
precision highp float;
in vec2 local;
in vec3 tint;
in float particleAlpha;
out vec4 color;
void main(){
  float r=dot(local,local);
  float falloff=exp(-r*5.)+.16*exp(-r*1.9);
  color=vec4(tint*falloff,particleAlpha*falloff);
}`;
