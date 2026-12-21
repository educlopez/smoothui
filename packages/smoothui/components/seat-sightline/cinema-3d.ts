import {
  AmbientLight,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  cameraPose,
  floorY,
  type Pair,
  type SceneColors,
  seatX,
  seatZ,
} from "./auditorium";

interface Location {
  scaleY?: number;
  tilt?: number;
  x: number;
  y: number;
  z: number;
}

const pigment = (context: CanvasRenderingContext2D, css: string) => {
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = css;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
};

function texture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const tile = document.createElement("canvas");
  tile.width = width;
  tile.height = height;
  const context = tile.getContext("2d");
  if (context) {
    paint(context);
  }
  return new CanvasTexture(tile);
}

function grainTexture() {
  const grain = texture(96, 96, (context) => {
    const field = context.createImageData(96, 96);
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 96; x++) {
        const i = (y * 96 + x) * 4;
        const weave = ((x + y) % 2) * 35;
        const luminance =
          105 + weave + ((x * 1117 + y * 631 + x * y * 19) % 49);
        field.data[i] = luminance;
        field.data[i + 1] = luminance;
        field.data[i + 2] = luminance;
        field.data[i + 3] = 255;
      }
    }
    context.putImageData(field, 0, 0);
  });
  grain.wrapS = RepeatWrapping;
  grain.wrapT = RepeatWrapping;
  grain.repeat.set(3, 3);
  return grain;
}

export function mountAuditorium(
  canvas: HTMLCanvasElement,
  artwork: HTMLCanvasElement,
  colors: SceneColors,
) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  const reader = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!(context && reader)) {
    return null;
  }

  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.23, 55);
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const instances: InstancedMesh[] = [];
  const canvasTexture = new CanvasTexture(artwork);
  canvasTexture.colorSpace = SRGBColorSpace;
  canvasTexture.anisotropy = Math.min(
    4,
    renderer.capabilities.getMaxAnisotropy(),
  );
  const grain = grainTexture();
  const warm = pigment(
    reader,
    `color-mix(in srgb,${colors.ink} 76%,${colors.amber})`,
  );
  const neutral = (amount: number) =>
    pigment(reader, `color-mix(in srgb,${colors.ink} ${amount}%,black)`);
  const green = pigment(
    reader,
    `color-mix(in srgb,${colors.ink} 69%,${colors.green})`,
  );
  scene.background = neutral(3);

  const stamp = new Object3D();
  const place = (
    geometry: BufferGeometry,
    material: Material,
    locations: Location[],
  ) => {
    geometries.add(geometry);
    materials.add(material);
    const mesh = new InstancedMesh(geometry, material, locations.length);
    for (const [i, { x, y, z, tilt = 0, scaleY = 1 }] of locations.entries()) {
      stamp.position.set(x, y, z);
      stamp.rotation.set(tilt, 0, 0);
      stamp.scale.set(1, scaleY, 1);
      stamp.updateMatrix();
      mesh.setMatrixAt(i, stamp.matrix);
    }
    scene.add(mesh);
    instances.push(mesh);
    return mesh;
  };

  const box = (
    geometry: BufferGeometry,
    material: Material,
    where: Location,
    parent: Group | Scene = scene,
  ) => {
    geometries.add(geometry);
    materials.add(material);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(where.x, where.y, where.z);
    parent.add(mesh);
    return mesh;
  };

  const finish = (color: Color, roughness: number, metalness = 0) =>
    new MeshStandardMaterial({ color, metalness, roughness });
  const upholstery = new MeshStandardMaterial({
    bumpMap: grain,
    bumpScale: 0.021,
    color: pigment(reader, `color-mix(in srgb,${colors.pink} 29%,black)`),
    roughness: 0.84,
  });
  const trim = finish(neutral(15), 0.53, 0.13);
  const seam = upholstery.clone();
  seam.color.multiplyScalar(0.82);
  const carpet = new MeshStandardMaterial({
    bumpMap: grain,
    bumpScale: 0.075,
    color: neutral(16),
    roughness: 1,
  });
  const brass = finish(warm.clone().multiplyScalar(0.36), 0.44, 0.44);
  const facade = finish(neutral(11), 0.69);
  const acoustic = finish(neutral(17), 0.87);
  const lit = new MeshBasicMaterial({ color: warm });
  const dark = new MeshBasicMaterial({ color: neutral(6) });

  box(new BoxGeometry(12.1, 0.26, 15.1), carpet, { x: 0, y: -0.13, z: 7.55 });
  box(new BoxGeometry(12.1, 6, 0.25), facade, { x: 0, y: 3, z: -0.17 });
  box(new BoxGeometry(11, 0.23, 1.42), acoustic, { x: 0, y: 0.06, z: 0.64 });
  box(new BoxGeometry(10.08, 4.1, 0.25), dark, { x: 0, y: 2.75, z: 0.03 });
  const screen = new MeshBasicMaterial({ map: canvasTexture });
  box(new PlaneGeometry(9.76, 3.8), screen, { x: 0, y: 2.75, z: 0.17 });

  const backs: Location[] = [];
  const inserts: Location[] = [];
  const cushions: Location[] = [];
  const supports: Location[] = [];
  const arms: Location[] = [];
  const ribs: Location[] = [];
  const diodes: Location[] = [];
  const housings: Location[] = [];
  const steps: Location[] = [];
  for (let row = 0; row < 8; row++) {
    const y = floorY(row);
    const z = seatZ(row);
    box(new BoxGeometry(12, 0.2 + y, 1.43), carpet, {
      x: 0,
      y: (y - 0.2) / 2,
      z,
    });
    steps.push({ x: 0, y: y - 0.022, z: z - 0.68 });
    for (let column = 0; column < 12; column++) {
      const x = seatX(column);
      backs.push({ tilt: 0.12, x, y: y + 0.786, z: z + 0.24 });
      inserts.push({ tilt: 0.12, x, y: y + 0.806, z: z + 0.376 });
      cushions.push({ tilt: -0.055, x, y: y + 0.43, z: z - 0.11 });
      supports.push({ x, y: y + 0.185, z });
      for (const side of [-1, 1]) {
        arms.push({ x: x + side * 0.34, y: y + 0.64, z: z - 0.08 });
      }
    }
  }

  for (const side of [-1, 1]) {
    box(new BoxGeometry(0.2, 6, 15.1), facade, {
      x: 6.15 * side,
      y: 3,
      z: 7.55,
    });
    box(new BoxGeometry(0.3, 0.22, 14.7), dark, {
      x: 6.01 * side,
      y: 5.64,
      z: 7.55,
    });
    for (let n = 0; n < 23; n++) {
      const z = 0.62 + n * 0.62;
      const base = Math.max(0.1, (z - 2.8) * 0.12);
      const y = (base + 5.65) / 2;
      const height = 5.65 - base;
      const linen = box(new BoxGeometry(0.022, 1, 0.55), acoustic, {
        x: 6.033 * side,
        y,
        z,
      });
      linen.scale.y = height;
      ribs.push({ scaleY: height, x: side * 5.93, y, z: z + 0.25 });
      housings.push({ scaleY: height, x: side * 5.805, y, z: z + 0.267 });
      diodes.push({ scaleY: height - 0.075, x: side * 5.765, y, z: z + 0.307 });
    }
  }
  place(
    new RoundedBoxGeometry(0.66, 0.78, 0.56, 4, 0.25).scale(1, 1, 0.52),
    upholstery,
    backs,
  );
  place(
    new RoundedBoxGeometry(0.39, 0.49, 0.36, 3, 0.17).scale(1, 1, 0.12),
    seam,
    inserts,
  );
  place(new RoundedBoxGeometry(0.62, 0.2, 0.66, 3, 0.1), upholstery, cushions);
  place(new RoundedBoxGeometry(0.34, 0.42, 0.37, 2, 0.055), trim, supports);
  place(new RoundedBoxGeometry(0.12, 0.12, 0.66, 2, 0.052), trim, arms);
  place(new BoxGeometry(0.32, 0.035, 0.1), brass, steps);
  place(new BoxGeometry(0.24, 1, 0.22), facade, ribs);
  place(new BoxGeometry(0.13, 1, 0.09), brass, housings);
  place(new BoxGeometry(0.019, 1, 0.027), lit, diodes);

  const ceiling = new Group();
  scene.add(ceiling);
  box(
    new BoxGeometry(12.2, 0.13, 15.1),
    facade,
    { x: 0, y: 5.94, z: 7.55 },
    ceiling,
  );
  const bulb = new BoxGeometry(0.066, 0.035, 0.16);
  for (let z = 1.3; z < 14; z += 1.8) {
    for (const x of [-4.6, -2.35, 0, 2.35, 4.6]) {
      box(bulb, lit, { x, y: 5.85, z }, ceiling);
    }
  }

  scene.add(new AmbientLight(neutral(44), 0.75));
  scene.add(new HemisphereLight(warm, neutral(24), 1.22));
  const spill = new PointLight(green, 15, 21, 1.72);
  spill.position.set(-0.2, 3.15, 0.78);
  scene.add(spill);
  for (const x of [-5.64, 5.64]) {
    for (const z of [3.7, 9.5]) {
      const edge = new PointLight(warm, 13, 9.5, 1.55);
      edge.position.set(x, 2.68, z);
      scene.add(edge);
    }
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 0;
  return {
    dispose() {
      for (const mesh of instances) {
        mesh.dispose();
      }
      for (const geometry of geometries) {
        geometry.dispose();
      }
      for (const material of materials) {
        material.dispose();
      }
      grain.dispose();
      canvasTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    render(
      w: number,
      h: number,
      ratio: number,
      t: number,
      look: number,
      pair: Pair,
    ) {
      if (w !== width || h !== height || ratio !== pixelRatio) {
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        width = w;
        height = h;
        pixelRatio = ratio;
      }
      const pose = cameraPose(w, h, t, look, pair);
      camera.position.set(...pose.origin);
      camera.aspect = w / h;
      camera.fov = (Math.atan(h / (2 * pose.lens)) * 360) / Math.PI;
      camera.lookAt(
        camera.position.x + Math.sin(pose.yaw) * Math.cos(pose.pitch),
        camera.position.y - Math.sin(pose.pitch),
        camera.position.z - Math.cos(pose.yaw) * Math.cos(pose.pitch),
      );
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[9] += (pose.horizon - 0.5) * 2;
      ceiling.visible = camera.position.y < 5.8;
      renderer.render(scene, camera);
    },
  };
}
