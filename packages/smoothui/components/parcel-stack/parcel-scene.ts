import RAPIER from "@dimforge/rapier3d-compat";
import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { parcelArt } from "./parcel-art";
import {
  DEFAULT_INK,
  type ParcelMark,
  type ParcelRows,
  stickerOnFront,
} from "./parcel-config";
import { parcelMascot } from "./parcel-mascot";

const EDGE = 1.02;
const STEP = 1 / 120;
const HALF = EDGE / 2;
let physics: Promise<void> | undefined;
export const loadParcels = () => {
  physics ??= RAPIER.init();
  return physics;
};

interface PointerSample {
  time: number;
  x: number;
  y: number;
}

export function mountParcels(
  root: HTMLDivElement,
  canvas: HTMLCanvasElement,
  options: {
    cartonColor: string;
    mark: ParcelMark | false;
    rows: ParcelRows;
  },
  unavailable: () => void,
) {
  const { cartonColor, mark, rows } = options;
  const stackCenter = rows.length * 0.4525;
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new OrthographicCamera(-3, 3, 3, -3, 0.1, 45);
  camera.position.set(1.75, stackCenter + 2.54, 15);
  camera.lookAt(0, stackCenter, 0);
  scene.add(new HemisphereLight(0xff_f5_e8, 0xd7_d1_cc, 1.65));
  const key = new DirectionalLight(0xff_f6_e8, 2.25);
  key.position.set(5, 9, 5);
  key.target.position.set(0, 1.7, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.camera.far = 25;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.028;
  key.shadow.radius = 7;
  scene.add(key, key.target);

  const floorGeometry = new PlaneGeometry(22, 8);
  const wallGeometry = new PlaneGeometry(22, 14);
  const floorShadow = new ShadowMaterial({ depthWrite: false, opacity: 0.15 });
  const wallShadow = new ShadowMaterial({ depthWrite: false, opacity: 0.2 });
  const floor = new Mesh(floorGeometry, floorShadow);
  floor.position.z = 3.1;
  floor.rotation.x = -Math.PI / 2;
  const wall = new Mesh(wallGeometry, wallShadow);
  wall.position.set(0, 7, -0.9);
  for (const plane of [floor, wall]) {
    plane.receiveShadow = true;
    scene.add(plane);
  }

  const world = new RAPIER.World({ x: 0, y: -16, z: 0 });
  world.timestep = STEP;
  world.numSolverIterations = 10;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(8, 0.18, 0.77)
      .setTranslation(0, -0.18, -0.12)
      .setFriction(0.78),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(8, 8, 0.12)
      .setTranslation(0, 3, -0.85)
      .setFriction(0.34),
  );
  const art = parcelArt(cartonColor);
  const geometry = new RoundedBoxGeometry(EDGE, EDGE, EDGE, 2, 0.025);
  const markGeometry = new PlaneGeometry(0.78, 0.78);
  const cubes = rows.flatMap((boxes, row) =>
    boxes.map((box, column) => {
      const label = art.label(box, column + row);
      const printed = box.front === "label" ? label : art.plain;
      const mesh = new Mesh(geometry, [
        label,
        label,
        art.cap,
        art.cap,
        printed,
        label,
      ]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mascot =
        mark && (!box.front || box.front === "mascot")
          ? parcelMascot(markGeometry, mark, DEFAULT_INK)
          : undefined;
      if (mascot) {
        mascot.mesh.position.set(0, 0.015, HALF + 0.0015);
        mesh.add(mascot.mesh);
      }
      if (box.sticker !== "none") {
        const material = art.sticker(box.sticker);
        if (stickerOnFront(box, row, rows.length)) {
          const frontSticker = new Mesh(art.foilGeometry, material);
          frontSticker.position.set(-0.25, 0.299, HALF + 0.002);
          frontSticker.rotation.z = column % 2 ? 0.055 : -0.033;
          mesh.add(frontSticker);
        }
        const sideSticker = new Mesh(art.foilGeometry, material);
        sideSticker.position.set(HALF + 0.002, 0.302, 0.25);
        sideSticker.rotation.y = Math.PI / 2;
        mesh.add(sideSticker);
      }
      scene.add(mesh);
      const x = (column - (boxes.length - 1) / 2) * (EDGE + 0.012);
      const y = HALF + row * (EDGE + 0.002);
      const z = row % 2 ? -0.04 : 0;
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(x, y, z)
          .setAngularDamping(0.34)
          .setLinearDamping(0.19)
          .setCcdEnabled(true),
      );
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(HALF, HALF, HALF)
          .setDensity(1)
          .setFriction(0.68)
          .setRestitution(0.16),
        body,
      );
      const pose = { x, y, z };
      return {
        body,
        column,
        mascot,
        mesh,
        pose,
        row,
        spawned: false,
        velocityY: 0,
      };
    }),
  );
  const meshes = cubes.map(({ mesh }) => mesh);
  const lookup = new Map(cubes.map((box) => [box.mesh.id, box]));
  const ray = new Raycaster();
  const ndc = new Vector2();
  const zero = { x: 0, y: 0, z: 0 };
  const hasMascots = cubes.some(({ mascot }) => mascot);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  let gazing: ReturnType<typeof parcelMascot> | undefined;
  let blinkTimer: number | undefined;
  let blinkIndex = 0;
  let frame = 0;
  let previousFrame = 0;
  let remainder = 0;
  let introAt = performance.now();
  let inside = true;
  let disposed = false;
  let sample: PointerSample | undefined;
  let touch: number | undefined;

  function queue() {
    if (!frame && inside && !disposed && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function scheduleBlink() {
    window.clearTimeout(blinkTimer);
    if (!(hasMascots && inside) || disposed || document.hidden) {
      return;
    }
    blinkTimer = window.setTimeout(
      () => {
        const visible = cubes.filter(
          ({ mascot, mesh }) => mascot && mesh.visible,
        );
        if (visible.length) {
          visible[blinkIndex % visible.length].mascot?.blink(performance.now());
          blinkIndex += 1;
          queue();
        }
        scheduleBlink();
      },
      3300 + Math.random() * 1400,
    );
  }

  function tick(now: number) {
    frame = 0;
    for (const box of cubes) {
      if (!box.spawned && now - introAt >= box.row * 100 + box.column * 34) {
        box.spawned = true;
        box.body.setEnabled(true);
        box.mesh.visible = true;
      }
    }
    const dt = previousFrame ? (now - previousFrame) / 1000 : STEP;
    remainder = Math.min(0.05, remainder + dt);
    while (remainder >= STEP) {
      world.step();
      remainder -= STEP;
    }
    let mascotActive = false;
    for (const box of cubes) {
      if (!(box.spawned && box.mesh.visible)) {
        continue;
      }
      const p = box.body.translation();
      const q = box.body.rotation();
      const velocityY = box.body.linvel().y;
      if (box.velocityY < -1.7 && velocityY - box.velocityY > 1.5) {
        box.mascot?.react(now, 0.7);
      }
      box.velocityY = velocityY;
      if (box.mascot?.update(now, Math.min(0.05, dt))) {
        mascotActive = true;
      }
      if (p.y < -6) {
        box.body.setEnabled(false);
        box.mesh.visible = false;
      }
      box.mesh.position.set(p.x, p.y, p.z);
      box.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
    renderer.render(scene, camera);
    previousFrame = 0;
    if (
      mascotActive ||
      cubes.some(
        ({ spawned, mesh, body }) =>
          !spawned || (mesh.visible && !body.isSleeping()),
      )
    ) {
      previousFrame = now;
      queue();
    }
  }

  function reset() {
    introAt = performance.now();
    previousFrame = 0;
    remainder = 0;
    sample = undefined;
    gazing = undefined;
    for (const box of cubes) {
      const { x, y, z } = box.pose;
      box.spawned = false;
      box.mascot?.reset();
      box.velocityY = 0;
      box.mesh.visible = false;
      box.body.setEnabled(false);
      box.body.setTranslation({ x, y: y + 0.15 + box.row * 0.055, z }, true);
      box.body.setLinvel(zero, true);
      box.body.setAngvel(zero, true);
      const yaw =
        box.row === rows.length - 1 && rows.at(-1)?.length === 1
          ? 0.18
          : (((box.column + box.row) % 3) - 1) * 0.035;
      box.body.setRotation(
        { w: Math.cos(yaw / 2), x: 0, y: Math.sin(yaw / 2), z: 0 },
        true,
      );
    }
    queue();
    scheduleBlink();
  }

  const bounds = () => canvas.getBoundingClientRect();
  const hit = (x: number, y: number, rect: DOMRect) => {
    ndc.set(
      ((x - rect.left) / rect.width) * 2 - 1,
      1 - ((y - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(ndc, camera);
    return ray
      .intersectObjects(meshes, false)
      .find(({ object }) => object.visible);
  };

  function aim(next?: PointerSample, rect?: DOMRect) {
    const contact = next && rect ? hit(next.x, next.y, rect) : undefined;
    const box = contact ? lookup.get(contact.object.id) : undefined;
    const point =
      contact && box?.mascot ? box.mesh.worldToLocal(contact.point) : undefined;
    const mascot = point && point.z > HALF - 0.06 ? box?.mascot : undefined;
    if (gazing && gazing !== mascot) {
      gazing.gaze(0, 0);
      queue();
    }
    gazing = mascot;
    if (gazing && point) {
      gazing.gaze(
        Math.max(-21, Math.min(21, point.x * 55)),
        Math.max(-13, Math.min(13, -point.y * 32)),
      );
      queue();
    }
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch" && event.pointerId !== touch) {
      return;
    }
    const next = { time: event.timeStamp, x: event.clientX, y: event.clientY };
    const previous = sample;
    sample = next;
    const rect = bounds();
    if (canHover.matches && event.pointerType === "mouse") {
      aim(next, rect);
    }
    if (!previous || next.time - previous.time > 160) {
      return;
    }
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const distance = Math.hypot(dx, dy);
    const scale = rect.height / (camera.top - camera.bottom);
    const speed =
      (distance * 1000) / Math.max(12, next.time - previous.time) / scale;
    if (distance < 3 || speed < 1.8) {
      return;
    }
    const reach = Math.min(7, Math.ceil(distance / 13));
    const moved = new Set<number>();
    for (let i = 1; i <= reach; i++) {
      const p = hit(
        previous.x + (dx * i) / reach,
        previous.y + (dy * i) / reach,
        rect,
      );
      if (!p || moved.has(p.object.id)) {
        continue;
      }
      const box = lookup.get(p.object.id);
      if (!box) {
        continue;
      }
      moved.add(p.object.id);
      const impulse = Math.min(3.65, speed * 0.235) * box.body.mass();
      box.mascot?.react(performance.now(), impulse / box.body.mass());
      box.body.applyImpulseAtPoint(
        {
          x: (impulse * dx) / distance,
          y: impulse * (0.25 - (0.68 * dy) / distance),
          z: impulse * 0.66,
        },
        p.point,
        true,
      );
      queue();
    }
  }

  const down = (event: PointerEvent) => {
    if (
      event.pointerType !== "touch" ||
      touch !== undefined ||
      !hit(event.clientX, event.clientY, bounds())
    ) {
      return;
    }
    touch = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    sample = { time: event.timeStamp, x: event.clientX, y: event.clientY };
  };
  const cancel = (event: PointerEvent) => {
    if (touch === event.pointerId) {
      touch = undefined;
      sample = undefined;
    }
  };
  const leave = () => {
    aim();
    if (touch === undefined) {
      sample = undefined;
    }
  };
  const resize = () => {
    const rect = root.getBoundingClientRect();
    const aspect = Math.max(0.2, rect.width / Math.max(1, rect.height));
    const height = Math.max(
      rows.length * EDGE + 1.1,
      ((rows[0]?.length ?? 0) * EDGE + 1.27) / aspect,
    );
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.left = (-height * aspect) / 2;
    camera.right = (height * aspect) / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    queue();
  };

  const resizer = new ResizeObserver(resize);
  const refreshVisibility = () => {
    if (inside && !document.hidden) {
      queue();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previousFrame = 0;
      sample = undefined;
      aim();
    }
    scheduleBlink();
  };
  const visibility = new IntersectionObserver(([entry]) => {
    inside = entry.isIntersecting;
    refreshVisibility();
  });
  const lost = (event: Event) => {
    event.preventDefault();
    unavailable();
  };
  resizer.observe(root);
  visibility.observe(root);
  document.addEventListener("visibilitychange", refreshVisibility);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", cancel);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("webglcontextlost", lost);
  resize();
  reset();

  return {
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(blinkTimer);
      document.removeEventListener("visibilitychange", refreshVisibility);
      resizer.disconnect();
      visibility.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", cancel);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", cancel);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", lost);
      key.shadow.dispose();
      geometry.dispose();
      markGeometry.dispose();
      for (const box of cubes) {
        box.mascot?.dispose();
      }
      floorGeometry.dispose();
      wallGeometry.dispose();
      floorShadow.dispose();
      wallShadow.dispose();
      art.dispose();
      world.free();
      renderer.dispose();
    },
    nudge() {
      const box = [...cubes].reverse().find(({ mesh }) => mesh.visible);
      if (!box) {
        return;
      }
      const point = new Vector3()
        .copy(box.mesh.position)
        .add(new Vector3(0, 0.24, HALF));
      box.body.applyImpulseAtPoint({ x: 1.6, y: 0.75, z: 1.15 }, point, true);
      box.mascot?.react(performance.now(), 1);
      queue();
    },
    reset,
  };
}
