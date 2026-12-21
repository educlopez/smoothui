import {
  ACESFilmicToneMapping,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import { createField } from "./fields";
import { fire } from "./fire";
import { air, earth } from "./terrain";
import { water } from "./water";

const shaders = { air, earth, fire, water };
export type Material = keyof typeof shaders;
export type View = "fill" | "band" | "horizontal";

const vertexShader = `
varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`;

// A single UI-space quad. Only the displacement/lighting field is volumetric.
// The DOM supplies the actual silhouette (button, rounded track, panel, etc).
function fragmentShader(material: Material) {
  return `
 uniform highp sampler3D waves;
 uniform vec2 size;
 uniform float t,level,velocity;
 uniform bool bandMode,horizontal;
 varying vec2 vUv;
 float aa;
 float hash(vec2 p){
   vec3 q=fract(p.xyx*.1031);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 ${shaders[material]}
 void main(){
   vec2 point=horizontal?vUv.yx:vUv;
   vec2 dimensions=horizontal?size.yx:size;
   float unit=min(dimensions.y,dimensions.x*1.6);
   vec2 p=point*dimensions/unit;
   aa=.94/unit;
   float strength=bandMode?1.:smoothstep(0.,.16,min(level,1.-level));
   float edge=bandMode?.605:level;
   float d=(edge-point.y)*dimensions.y/unit;
   // A changing reading throws a wave across the container; settling
   // restores the true level. Empty and full frames have exact endpoints.
   d+=strength*velocity*sin(point.x*5.7+t*2.)*.065;
   if(d<-.48||(!bandMode&&level<=0.)){gl_FragColor=vec4(0.);return;}
   vec4 result=shade(p,d,strength);
   if(bandMode){
     float core=1.-smoothstep(.022,.086,abs(point.y-.5));
     result.a=max(result.a,core);
   }else if(level>=1.)result.a=1.;
   gl_FragColor=result;
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb*=gl_FragColor.a;
 }
 `;
}

export function createSurface(
  canvas: HTMLCanvasElement,
  material: Material,
  view: View,
  signal: AbortSignal,
) {
  if (
    signal.aborted ||
    !canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
    })
  ) {
    return null;
  }
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: false,
    canvas,
    premultipliedAlpha: true,
  });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const texture = createField(material);
  const uniforms = {
    bandMode: { value: view === "band" },
    horizontal: { value: view === "horizontal" },
    level: { value: 0 },
    size: { value: new Vector2() },
    t: { value: 0 },
    velocity: { value: 0 },
    waves: { value: texture },
  };
  const program = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    fragmentShader: fragmentShader(material),
    uniforms,
    vertexShader,
  });
  const quad = new PlaneGeometry(2, 2);
  const scene = new Scene();
  scene.add(new Mesh(quad, program));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function resize() {
    const width = Math.max(1, canvas.clientWidth),
      height = Math.max(1, canvas.clientHeight);
    const scale = Math.min(
      2,
      window.devicePixelRatio,
      Math.sqrt(300_000 / (width * height)),
    );
    const w = Math.round(width * scale),
      h = Math.round(height * scale);
    if (w !== canvas.width || h !== canvas.height) {
      renderer.setSize(w, h, false);
    }
    uniforms.size.value.set(w, h);
  }
  resize();
  let last: number | undefined;
  return {
    dispose() {
      texture.dispose();
      quad.dispose();
      program.dispose();
      renderer.dispose();
    },
    draw(seconds: number, value: number) {
      uniforms.t.value = seconds;
      uniforms.level.value = value;
      const speed = value - (last ?? value);
      uniforms.velocity.value = Math.max(
        -1,
        Math.min(1, uniforms.velocity.value * 0.84 + speed * 3.2),
      );
      last = value;
      renderer.render(scene, camera);
    },
    resize,
  };
}
