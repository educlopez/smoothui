import {
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from "three";
import type { PrintDrumItem } from "./index";

const RADIUS = 1.72;
const HEIGHT = 1.49;

export function cylinderDimensions(count: number) {
  const panel = (Math.PI * 2) / Math.max(1, count);
  return { arc: panel * 0.965, panel, segments: 32 };
}

export function mountDrum(
  element: HTMLCanvasElement,
  host: HTMLElement,
  items: readonly PrintDrumItem[],
  notify: (ready: boolean) => void,
) {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas: element,
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 30);
  camera.position.set(0, -2.72, 7.6);
  camera.lookAt(0, 0, 0);
  const drum = new Group();
  scene.add(drum);
  const loader = new TextureLoader();
  const { arc, panel, segments } = cylinderDimensions(items.length);
  const meshes: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  let active = true;
  let loaded = 0;
  let complete = false;
  const draw = () => {
    if (active) {
      renderer.render(scene, camera);
    }
  };

  for (const [i, item] of items.entries()) {
    const geometry = new CylinderGeometry(
      RADIUS,
      RADIUS,
      HEIGHT,
      segments,
      1,
      true,
      panel * i - arc / 2,
      arc,
    );
    const material = new MeshBasicMaterial({
      side: DoubleSide,
      toneMapped: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    drum.add(mesh);
    meshes.push(mesh);
    const map = loader.load(
      item.src,
      (texture) => {
        if (!active) {
          texture.dispose();
          return;
        }
        const aspect = texture.image.width / texture.image.height;
        const panelAspect = (arc * RADIUS) / HEIGHT;
        const x = Math.min(1, panelAspect / aspect);
        const y = Math.min(1, aspect / panelAspect);
        texture.repeat.set(x, y);
        texture.offset.set((1 - x) / 2, (1 - y) / 2);
        texture.needsUpdate = true;
        mesh.visible = true;
        loaded += 1;
        if (loaded === items.length && !complete) {
          complete = true;
          notify(true);
        }
        draw();
      },
      undefined,
      () => {
        if (active) {
          notify(false);
        }
      },
    );
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = Math.min(6, renderer.capabilities.getMaxAnisotropy());
    material.map = map;
  }

  function measure() {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.zoom = Math.min(1.52, camera.aspect / 1.05);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(w, h, false);
    draw();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(host);
  measure();
  const lost = () => notify(false);
  element.addEventListener("webglcontextlost", lost);
  return {
    angle(value: number) {
      drum.rotation.y = MathUtils.degToRad(value);
      draw();
    },
    dispose() {
      active = false;
      observer.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
    },
  };
}
