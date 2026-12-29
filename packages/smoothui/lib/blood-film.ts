// A wet film on the GPU. Capsules are stamped into a persistent height map,
// blurred so neighbours merge like a liquid, then lit from the slope.

import type { Layers } from "./blood-fluid";

/** x0, y0, x1, y1, r0, r1, height, time. Positions in CSS pixels. */
export const STAMP_SIZE = 8;
const MAX_STAMPS = 2048;

const HEADER = `#version 300 es
precision highp float;
`;
const SCREEN = `${HEADER}
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
 uv=p;
}`;
const STAMP_VERTEX = `${HEADER}
layout(location=0) in vec4 line;
layout(location=1) in vec4 body;
uniform vec2 size;
out vec2 at;
flat out vec4 seg;
flat out vec4 info;
void main(){
 float reach=max(body.x,body.y)*1.2+1.;
 vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
 at=mix(min(line.xy,line.zw)-reach,max(line.xy,line.zw)+reach,corner);
 seg=line;info=body;
 gl_Position=vec4(at/size*2.-1.,0.,1.);
}`;
const STAMP_FRAGMENT = `${HEADER}
in vec2 at;
flat in vec4 seg;
flat in vec4 info;
uniform int kind;
out vec4 color;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 d=seg.zw-seg.xy;
 float k=clamp(dot(at-seg.xy,d)/max(dot(d,d),.0001),0.,1.);
 float r=mix(info.x,info.y,k);
 r*=1.+(noise(at*.045)-.5)*.34*min(1.,13./r);
 float q=length(at-seg.xy-d*k)/max(r,.01);
 if(q>=1.)discard;
 // Soft by about a pixel, so the blur never starts from a staircase.
 float rim=clamp((1.-q)*r*1.4,0.,1.);
 if(kind==0){color=vec4(info.z*sqrt(1.-q*q),info.w*rim,rim,1.);return;}
 // Film: streaks run along the movement, so vary the tone across it.
 vec2 dir=d/max(length(d),.001),side=vec2(-dir.y,dir.x);
 float across=kind==2?dot(at-seg.xy,side):dot(at,side);
 float along=dot(at,dir);
 float streak=noise(vec2(across*.62+40.,along*.012))*.6+noise(vec2(across*.2,along*.02+7.))*.4;
 // A brush running dry only leaves blood on its fullest bristles.
 float keep=clamp((info.z*1.7+streak*1.9-1.12)*3.,0.,1.);
 float cov=smoothstep(0.,.3,1.-q)*(kind==2?keep:1.);
 // Alpha is the volume the film still carries. A brushed streak has none.
 color=vec4(cov*clamp((streak*1.9-.35)*(.35+.65*info.z),0.,1.),info.w*cov,cov,kind==1?sqrt(1.-q*q):0.);
}`;
const COMPOSE = `${HEADER}
in vec2 uv;
uniform sampler2D film,page,trail;
uniform float fill,fillTime,now;
out vec4 color;
void main(){
 vec4 f=texture(film,uv);
 // A run stays full from the pool to its tip, then drains from its sides in.
 vec4 t=texture(trail,uv);
 if(t.a>.01){
  float age=now-t.g/max(t.b,.001);
  float drain=smoothstep(.8,11.,age+t.r*2.5-1.2);
  float full=smoothstep(drain*1.15-.12,drain*1.15+.14,t.a);
  f=max(f,vec4(t.a*full*(1.-drain*.7),t.g/max(t.b,.001)*full,full,full));
 }
 if(fill>0.){
  float edge=fill*1.2-.1+sin(uv.x*31.)*.025+sin(uv.x*73.+1.7)*.018;
  float a=texture(page,uv).a*(1.-smoothstep(edge-.02,edge+.02,uv.y));
  if(a>.02)f=max(f,vec4(a*.8,fillTime*a,a,a));
 }
 color=f;
}`;
const BLUR = `${HEADER}
in vec2 uv;
uniform sampler2D film;
uniform vec2 axis;
uniform float sigma;
out vec4 color;
// Every texel counts: pairs are read between texels, with no gaps.
void main(){
 vec4 sum=texture(film,uv);
 float total=1.;
 int pairs=int(ceil(sigma*1.35));
 for(int i=0;i<pairs;i++){
  float a=float(i)*2.+1.,b=a+1.;
  float wa=exp(-.5*a*a/(sigma*sigma)),wb=exp(-.5*b*b/(sigma*sigma));
  float w=wa+wb;
  vec2 at=axis*(a+wb/w);
  sum+=(texture(film,uv+at)+texture(film,uv-at))*w;
  total+=2.*w;
 }
 color=sum/total;
}`;
const LIGHT = `${HEADER}
in vec2 uv;
uniform sampler2D film,page,wide,bulk,skin;
uniform vec2 size;
uniform vec3 tint;
uniform float now,linger,refracts,texel;
out vec4 color;
// The edge follows the fine blur, so spray survives. The wide one closes
// concave corners the way surface tension does.
float shape(vec2 st){
 return max(texture(film,st).b-.36,(texture(wide,st).b-.47)*1.3);
}
// Distance to the edge in pixels, from real neighbours. fwidth works in 2x2
// blocks and leaves steps along a curve.
float edge(vec2 st,float value){
 vec2 e=vec2(texel,0.)/size.x,f=vec2(0.,texel)/size.y;
 vec2 g=vec2(shape(st+e)-shape(st-e),shape(st+f)-shape(st-f))*.5;
 return clamp(value/max(length(g),.004)+.5,0.,1.);
}
float skinEdge(vec2 st,float value){
 vec2 e=vec2(texel,0.)/size.x,f=vec2(0.,texel)/size.y;
 vec2 g=vec2(texture(skin,st+e).b-texture(skin,st-e).b,texture(skin,st+f).b-texture(skin,st-f).b)*.5;
 return clamp(value/max(length(g),.004)+.5,0.,1.);
}
float heightAt(vec2 p){
 vec2 st=p/size;
 vec4 fine=texture(film,st);
 return fine.r*.03+fine.b*.14+texture(wide,st).b*1.22+texture(bulk,st).b*1.25;
}
void main(){
 vec2 st=vec2(uv.x,1.-uv.y),p=st*size;
 vec4 w=texture(wide,st);
 float age=now-w.g/max(w.b,.001);
 float gone=linger>0.?smoothstep(linger,linger+2.4,age):0.;
 float field=shape(st)-gone*.75;
 float cover=edge(st,field)*(1.-gone*gone);
 // Contact shadow, thrown down and to the right.
 vec4 veil=texture(wide,(p-vec2(3.5,5.))/size);
 float veilAge=now-veil.g/max(veil.b,.0001);
 float shade=smoothstep(.12,.85,veil.b)*.3;
 if(linger>0.)shade*=1.-smoothstep(linger,linger+2.4,veilAge);
 // Film on the wall: flat, no relief, lighter where it was spread thin.
 vec4 s=texture(skin,st);
 float since=now-s.g/max(s.b,.001);
 float left=linger>0.?1.-smoothstep(linger,linger+2.4,since):1.;
 float on=skinEdge(st,s.b-.42)*left;
 float tone=clamp(s.r/max(s.b,.001),0.,1.);
 vec3 thin=mix(tint*1.16+vec3(.05,.1,.06),tint*.84,smoothstep(.05,.75,tone));
 thin*=mix(.84,1.,smoothstep(.42,.75,s.b));
 // A film still has a rounded lip: lit on one side, darker on the other.
 vec2 lip=vec2(texture(skin,st+vec2(2.,0.)/size).b-texture(skin,st-vec2(2.,0.)/size).b,
               texture(skin,st+vec2(0.,2.)/size).b-texture(skin,st-vec2(0.,2.)/size).b);
 float wetFilm=1.-smoothstep(3.,12.,since);
 thin*=1.+dot(lip,vec2(.34,.4));
 thin+=vec3(1.,.72,.7)*pow(clamp(dot(lip,vec2(.62,.7)),0.,1.),2.)*.5*wetFilm;
 thin=mix(thin,thin*vec3(.72,.6,.56),smoothstep(6.,24.,since));
 vec4 base=vec4(0,0,0,shade);
 base=vec4(thin,1.)*on*mix(.7,.96,smoothstep(0.,.6,tone))+base*(1.-on*.9);
 if(cover<=0.){color=base;return;}
 float h=heightAt(p);
 float dry=smoothstep(8.,26.,age);
 vec2 slope=vec2(heightAt(p+vec2(2.2,0))-heightAt(p-vec2(2.2,0)),
                 heightAt(p+vec2(0,2.2))-heightAt(p-vec2(0,2.2)));
 vec3 n=normalize(vec3(-slope*mix(2.1,1.35,dry),1.));
 // Turbid liquid: scarlet where it is thin, saturated crimson in the mass.
 vec3 body=mix(tint*1.18+vec3(.05,.03,.02),tint*.66,1.-exp(-h*1.5));
 float side=dot(n,normalize(vec3(-.4,-.6,.7)));
 body*=.72+.4*max(side,0.);
 // Light that entered on the lit side leaves through the far edge.
 body+=tint*vec3(.55,.9,.9)*smoothstep(.25,.8,dot(n.xy,normalize(vec2(.5,.8))))*.42*(1.-dry);
 body=mix(body,body*vec3(.62,.5,.48),dry);
 float solid=1.-exp(-(1.5+h*4.));
 vec4 under=texture(page,clamp(st-n.xy*(9.*(1.-dry))/size,vec2(0),vec2(1)))*refracts;
 vec3 lit=body*solid+under.rgb*tint*(1.-solid);
 float alpha=solid+under.a*(1.-solid);
 vec3 mirror=reflect(vec3(0,0,-1),n);
 // A tall window up and to the left, and a narrow strip on the right.
 vec2 a=abs(mirror.xy-vec2(-.62,-.34))-vec2(.1,.4);
 vec2 b=abs(mirror.xy-vec2(.72,-.12))-vec2(.07,.34);
 // Where the reflection sweeps past within a pixel, spread it out and dim it
 // instead of letting it break into dots.
 float rush=min(length(fwidth(mirror.xy)),1.);
 float calm=.8/(.8+rush);
 float glint=(1.-smoothstep(-.05-rush*.25,.05+rush*.4,max(a.x,a.y)))*calm*1.08;
 glint=max(glint,(1.-smoothstep(-.06-rush*.25,.08+rush*.5,max(b.x,b.y)))*.42*calm);
 float sky=smoothstep(.1,.95,-mirror.y)*.1;
 float gloss=(glint*.95+sky)*mix(1.,.05,dry);
 lit+=gloss*mix(vec3(1),tint+.35,.1);
 vec4 blood=vec4(min(lit,vec3(1)),max(alpha,min(gloss,1.)))*cover;
 color=blood+base*(1.-blood.a);
}`;

const link = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const program = gl.createProgram();
  if (!program) {
    return null;
  }
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
};

export interface FilmFrame {
  /** Scales the surface tension. Small lettering needs less than a puddle. */
  body: number;
  /** 0 to 1: how much of the captured lettering is filled from the top. */
  fill: number;
  fillTime: number;
  linger: number;
  now: number;
  tint: readonly [number, number, number];
}

// `stain` and `film` persist; `skin` is the film softened for this frame. `fine`, `wide` and `bulk` are the same frame at three blur
// scales, and `scratch` is the partner for every two-pass step.
const LAYERS = [
  "stain",
  "film",
  "scratch",
  "fine",
  "skin",
  "wide",
  "bulk",
  "half",
] as const;
type Layer = (typeof LAYERS)[number];
interface Target {
  frame: WebGLFramebuffer | null;
  texture: WebGLTexture | null;
}

export const createFilm = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl?.getExtension("EXT_color_buffer_float")) {
    return null;
  }
  const stamp = link(gl, STAMP_VERTEX, STAMP_FRAGMENT);
  const compose = link(gl, SCREEN, COMPOSE);
  const blur = link(gl, SCREEN, BLUR);
  const light = link(gl, SCREEN, LIGHT);
  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  const page = gl.createTexture();
  if (!(stamp && compose && blur && light && buffer && vao && page)) {
    return null;
  }
  const programs = [stamp, compose, blur, light];
  const activate = gl.useProgram.bind(gl);
  const at = (program: WebGLProgram, name: string) =>
    gl.getUniformLocation(program, name);
  const u = {
    axis: at(blur, "axis"),
    fill: at(compose, "fill"),
    kind: at(stamp, "kind"),
    composeNow: at(compose, "now"),
    fillTime: at(compose, "fillTime"),
    linger: at(light, "linger"),
    now: at(light, "now"),
    refracts: at(light, "refracts"),
    sigma: at(blur, "sigma"),
    size: at(light, "size"),
    stampSize: at(stamp, "size"),
    texel: at(light, "texel"),
    tint: at(light, "tint"),
  };
  for (const program of [compose, light]) {
    activate(program);
    gl.uniform1i(at(program, "page"), 1);
  }
  activate(compose);
  gl.uniform1i(at(compose, "trail"), 5);
  activate(light);
  gl.uniform1i(at(light, "wide"), 2);
  gl.uniform1i(at(light, "bulk"), 3);
  gl.uniform1i(at(light, "skin"), 4);

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    MAX_STAMPS * STAMP_SIZE * Float32Array.BYTES_PER_ELEMENT,
    gl.DYNAMIC_DRAW,
  );
  for (const slot of [0, 1]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 32, slot * 16);
    gl.vertexAttribDivisor(slot, 1);
  }
  gl.bindVertexArray(null);

  const smooth = () => {
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    }
    for (const kind of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
      gl.texParameteri(gl.TEXTURE_2D, kind, gl.LINEAR);
    }
  };
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, page);
  smooth();
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(4),
  );
  gl.activeTexture(gl.TEXTURE0);

  const target = (): Target => ({
    frame: gl.createFramebuffer(),
    texture: gl.createTexture(),
  });
  const layers: Record<Layer, Target> = {
    bulk: target(),
    film: target(),
    fine: target(),
    half: target(),
    scratch: target(),
    skin: target(),
    stain: target(),
    wide: target(),
  };
  let width = 0;
  let height = 0;
  let css = { height: 0, width: 0 };
  let hasPage = false;
  // Stains and film keep their own pixels per CSS pixel. Copying them across
  // a resize is then a plain move, and dragging a window edge cannot blur them.
  let density = 0;
  let wall: [number, number] = [0, 0];
  let rest = { x: 0, y: 0 };

  // The widest blur has no detail left, so half the pixels are enough.
  const sizeOf = (name: Layer): [number, number] => {
    if (name === "stain" || name === "film") {
      return wall;
    }
    return name === "bulk" || name === "half"
      ? [Math.ceil(width / 2), Math.ceil(height / 2)]
      : [width, height];
  };
  const allocate = () => {
    ({ width, height } = canvas);
    for (const name of LAYERS) {
      const { frame, texture } = layers[name];
      const [w, h] = sizeOf(name);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      smooth();
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA16F,
        w,
        h,
        0,
        gl.RGBA,
        gl.HALF_FLOAT,
        null,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      );
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  };
  const press = (name: Layer, stamps: number[], kind = 0) => {
    if (!stamps.length) {
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, layers[name].frame);
    gl.viewport(0, 0, ...sizeOf(name));
    activate(stamp);
    gl.uniform1i(u.kind, kind);
    gl.uniform2f(u.stampSize, canvas.clientWidth, canvas.clientHeight);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const batch = MAX_STAMPS * STAMP_SIZE;
    for (let i = 0; i < stamps.length; i += batch) {
      const data = new Float32Array(stamps.slice(i, i + batch));
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / STAMP_SIZE);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, width, height);
  };
  const screen = (from: Layer, to: Layer | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? layers[to].frame : null);
    gl.bindTexture(gl.TEXTURE_2D, layers[from].texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** Gaussian blur, with the radius in CSS pixels. */
  const soften = (from: Layer, to: Layer, radius: number) => {
    const [w, h] = sizeOf(to);
    const middle = w === width ? "scratch" : "half";
    gl.viewport(0, 0, w, h);
    gl.uniform1f(u.sigma, Math.max(0.6, (w / canvas.clientWidth) * radius));
    gl.uniform2f(u.axis, 1 / w, 0);
    screen(from, middle);
    gl.uniform2f(u.axis, 0, 1 / h);
    screen(middle, to);
    gl.viewport(0, 0, width, height);
  };

  return {
    clear() {
      gl.clearColor(0, 0, 0, 0);
      for (const name of ["stain", "film"] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, layers[name].frame);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
    },
    dispose() {
      for (const name of LAYERS) {
        gl.deleteFramebuffer(layers[name].frame);
        gl.deleteTexture(layers[name].texture);
      }
      gl.deleteTexture(page);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      for (const program of programs) {
        gl.deleteProgram(program);
      }
    },
    draw({ body, brush, live, track }: Layers, frame: FilmFrame) {
      gl.viewport(0, 0, width, height);
      press("stain", body);
      press("film", track, 1);
      press("film", brush, 2);
      activate(compose);
      gl.uniform1f(u.fill, hasPage ? frame.fill : 0);
      gl.uniform1f(u.fillTime, frame.fillTime);
      gl.uniform1f(u.composeNow, frame.now);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, layers.film.texture);
      gl.activeTexture(gl.TEXTURE0);
      screen("stain", "fine");
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      press("fine", live);
      activate(blur);
      soften("film", "skin", 0.9);
      soften("fine", "fine", Math.min(2, 0.8 + frame.body * 1.6));
      soften("fine", "wide", 3.6 * frame.body);
      soften("wide", "bulk", 9.5 * frame.body);
      const inputs = [
        [gl.TEXTURE2, layers.wide],
        [gl.TEXTURE3, layers.bulk],
        [gl.TEXTURE4, layers.skin],
      ] as const;
      for (const [unit, layer] of inputs) {
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      }
      gl.activeTexture(gl.TEXTURE0);
      activate(light);
      gl.uniform2f(u.size, canvas.clientWidth, canvas.clientHeight);
      gl.uniform3f(u.tint, ...frame.tint);
      gl.uniform1f(u.now, frame.now);
      gl.uniform1f(u.linger, frame.linger);
      gl.uniform1f(u.texel, canvas.clientWidth / width);
      // Lettering is the mask itself, so there is nothing below to bend.
      gl.uniform1f(u.refracts, hasPage && frame.fill === 0 ? 1 : 0);
      screen("fine", null);
      // They are written again next frame, so do not leave them bound.
      for (const [unit] of inputs) {
        gl.activeTexture(unit);
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
      gl.activeTexture(gl.TEXTURE0);
    },
    forget() {
      hasPage = false;
    },
    /**
     * Reallocate after a size change. With `move`, the blood already on the
     * wall is copied across, moved by that many CSS pixels. `force` moves it
     * even when the size is the same.
     */
    resize(move?: { x: number; y: number }, force = false) {
      const { clientHeight, clientWidth } = canvas;
      if (
        !force &&
        canvas.width === width &&
        canvas.height === height &&
        clientWidth === css.width &&
        clientHeight === css.height
      ) {
        return false;
      }
      css = { height: clientHeight, width: clientWidth };
      const old = {
        density,
        size: wall,
        stain: layers.stain,
        tracks: layers.film,
      };
      const moving = move && density > 0;
      const wanted = canvas.width / clientWidth;
      // Only resample for a real change of scale, such as another display.
      if (!moving || Math.abs(Math.log(wanted / density)) > 0.25) {
        density = wanted;
      }
      wall = [
        Math.max(1, Math.round(clientWidth * density)),
        Math.max(1, Math.round(clientHeight * density)),
      ];
      if (moving) {
        layers.stain = target();
        layers.film = target();
      }
      allocate();
      if (moving) {
        const zoom = density / old.density;
        const x = move.x * density + rest.x * zoom;
        const y = move.y * density + rest.y * zoom;
        const left = Math.round(x);
        const top = Math.round(y);
        // Carry the fraction, or many small steps would add up to a drift.
        rest = { x: x - left, y: y - top };
        for (const [from, to] of [
          [old.stain, layers.stain],
          [old.tracks, layers.film],
        ] as const) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.frame);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.frame);
          gl.blitFramebuffer(
            0,
            0,
            ...old.size,
            left,
            top,
            left + Math.round(old.size[0] * zoom),
            top + Math.round(old.size[1] * zoom),
            gl.COLOR_BUFFER_BIT,
            zoom === 1 ? gl.NEAREST : gl.LINEAR,
          );
          gl.deleteFramebuffer(from.frame);
          gl.deleteTexture(from.texture);
        }
      }
      return true;
    },
    upload(image: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, page);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      gl.activeTexture(gl.TEXTURE0);
      hasPage = true;
    },
  };
};
