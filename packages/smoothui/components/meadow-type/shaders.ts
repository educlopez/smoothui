// Each instance is a tapered blade. The text is a colour mask sampled only at
// the root, so the lettering bends with the grass rather than sliding above it.
const field = `
float hash(float n) {
  uint state=uint(n)*747796405u+2891336453u;
  uint word=((state>>((state>>28u)+4u))^state)*277803737u;
  return float((word>>22u)^word)/4294967296.;
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  float n=i.x+73.*i.y;
  return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+73.),hash(n+74.),f.x),f.y);
}
float edgeOfField(float x) { return .94+.055*sin(x*15.+.6)+.02*sin(x*42.); }
vec3 grassColour(vec2 p) {
  float cloud=noise(p*vec2(4.5,2.4)+3.);
  float streaks=noise(p*vec2(16.,8.)+vec2(-p.y*12.,0.));
  float bright=clamp(smoothstep(.24,.76,cloud)*.75
    +.5*smoothstep(.58,1.,p.y)+streaks*.27,0.,1.);
  bright*=1.-.39*exp(-dot((p-vec2(.5,.46))*vec2(2.4,5.),(p-vec2(.5,.46))*vec2(2.4,5.)));
  vec3 turf=mix(vec3(.026,.27,.15),vec3(.16,.55,.18),bright);
  return mix(turf,vec3(.75,.85,.23),smoothstep(.59,.98,bright));
}
`;

export const vertex = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform float wind;
uniform int count;
uniform bool ground;
uniform sampler2D lettering;
uniform vec4 wakes[8];
out vec3 ink;
out vec2 blade;
out float pale;
${field}
void main() {
  if(ground){
    blade=vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    ink=vec3(0.);
    pale=0.;
    gl_Position=vec4(blade.x*2.-1.,1.-blade.y*2.,0.,1.);
    return;
  }
  float id=float(gl_InstanceID);
  float r=hash(id+11.);
  vec2 root=vec2(hash(id+1.),(id+hash(id+31.))/float(count));
  float cloud=noise(root*vec2(4.5,2.4)+3.);
  if(root.y>edgeOfField(root.x)){ gl_Position=vec4(3.,3.,0.,1.); return; }

  vec3 turf=grassColour(root);
  float letter=texture(lettering,root).a;
  pale=letter;
  ink=mix(turf,vec3(.93,.98,.79),smoothstep(.15,.83,letter));
  ink*=mix(.77+.53*hash(id+13.),.93+.18*hash(id+13.),letter);

  float h=(.022+.077*pow(r,1.3))*(.8+.28*cloud);
  h*=mix(.9,1.22,root.y);
  h=mix(h,.018+.022*r,letter);
  float gust=sin(root.x*23.-root.y*17.-time*2.7)*.14
    +sin(root.x*9.+root.y*7.-time*1.6)*.22;
  vec2 slope=vec2(mix(.62,.27,letter)+gust*wind+(hash(id+6.)-.5)*.7,-1.);
  for(int j=0;j<8;j++){
    vec4 wake=wakes[j];
    vec2 delta=(root-wake.xy)*vec2(size.x/size.y,1.);
    float d=length(delta);
    float push=exp(-d*d/((.13+wake.w*.05)*(.13+wake.w*.05)))*wake.z;
    slope+=vec2(normalize(delta+vec2(.0001)).x*.95,.48+delta.y*.42)*push;
  }

  float along=float(gl_VertexID / 2)/4.;
  float side=float(gl_VertexID % 2)*2.-1.;
  float halfWidth=mix(.0011,.0051,hash(id+100.))*(1.-along)*(.58+.42*root.y)*(1.+letter*.85);
  vec2 pos=root+vec2(slope.x*h*pow(along,1.4)+side*halfWidth,min(-.2,slope.y)*h*along);
  gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.,0.,1.);
  blade=vec2(side,along);
}`;

export const fragment = `#version 300 es
precision highp float;
precision highp int;
uniform bool ground;
in vec3 ink;
in vec2 blade;
in float pale;
out vec4 pixel;
${field}
void main(){
  if(ground){
    float border=edgeOfField(blade.x)-.032;
    float edge=1.-smoothstep(border-.025,border,blade.y);
    pixel=vec4(grassColour(blade)*.84,edge);
    return;
  }
  float edge = 1.-smoothstep(.24,1.,abs(blade.x));
  float opacity=mix(.52+edge*.43,.78+edge*.22,pale);
  pixel=vec4(ink*mix(.72+blade.y*.45,.9+blade.y*.19,pale),opacity);
}`;
