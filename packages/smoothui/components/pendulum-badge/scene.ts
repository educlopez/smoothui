import {
  AmbientLight,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DirectionalLight,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  type BadgeCopy,
  makeBadge,
  makeShadow,
  makeWeave,
  readPalette,
} from "./model";
import { applyWebbingTension, createRig, HOOK, ORIGIN, ROPE_REST } from "./rig";

const SAMPLES = 38;
const WIDTH = 0.235;
const POINTS = SAMPLES + 1;

function createRibbon(palette: ReturnType<typeof readPalette>) {
  const geo = new BufferGeometry();
  const positions = new Float32Array(SAMPLES * 6 * 3);
  const uvs = new Float32Array(SAMPLES * 6 * 2);
  const strip = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  for (let i = 0; i < SAMPLES; i++) {
    for (const [j, [side, next]] of strip.entries()) {
      const k = (i * 6 + j) * 2;
      uvs[k] = side;
      uvs[k + 1] = ((i + next) / SAMPLES) * 2.25;
    }
  }
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("uv", new BufferAttribute(uvs, 2));
  const map = makeWeave(palette);
  map.wrapT = RepeatWrapping;
  const mesh = new Mesh(
    geo,
    new MeshStandardMaterial({ map, roughness: 0.92, side: DoubleSide }),
  );
  mesh.frustumCulled = false;
  const sample = Array.from({ length: POINTS }, () => new Vector3());
  const edges = Array.from({ length: POINTS }, () => new Vector3());
  const tangent = new Vector3();
  const face = new Vector3();
  const normal = new Vector3(0, 0, 1);
  const endFace = new Vector3();
  const vertex = new Vector3();
  return {
    mesh,
    paint(path: CatmullRomCurve3, rotation: Quaternion) {
      endFace.set(0, 0, 1).applyQuaternion(rotation);
      for (let i = 0; i < POINTS; i++) {
        path.getPoint(i / SAMPLES, sample[i]);
      }
      for (let i = 0; i < POINTS; i++) {
        tangent
          .subVectors(
            sample[Math.min(SAMPLES, i + 1)],
            sample[Math.max(0, i - 1)],
          )
          .normalize();
        face
          .copy(normal)
          .lerp(endFace, MathUtils.smoothstep(i / SAMPLES, 0.57, 1) * 0.8);
        edges[i]
          .crossVectors(tangent, face)
          .normalize()
          .multiplyScalar(WIDTH / 2);
      }
      for (let i = 0; i < SAMPLES; i++) {
        for (const [j, [side, next]] of strip.entries()) {
          vertex
            .copy(sample[i + next])
            .addScaledVector(edges[i + next], side ? 1 : -1);
          vertex.toArray(positions, (i * 6 + j) * 3);
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

interface Drag {
  id: number;
  lastTime: number;
  local: Vector3;
  plane: Plane;
  target: Vector3;
  velocity: Vector3;
}

export function mountBadge(
  host: HTMLDivElement,
  canvas: HTMLCanvasElement,
  control: HTMLButtonElement,
  copy: BadgeCopy,
  onLost: () => void,
) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, canvas });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.91;
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 42);
  camera.position.set(0, 0.22, 10.1);
  camera.lookAt(0, 0.22, 0);
  const generator = new PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const reflections = generator.fromScene(studio, 0.035);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.7;
  studio.dispose();
  generator.dispose();

  const palette = readPalette(host);
  const badge = makeBadge(copy, palette);
  const shadow = makeShadow(palette);
  const ribbon = createRibbon(palette);
  const key = new DirectionalLight(0xff_fa_f4, 1.6);
  key.position.set(-4, 6, 8);
  const fill = new DirectionalLight(0xe4_ee_ff, 1.15);
  fill.position.set(4, 0, -4);
  scene.add(
    badge,
    ribbon.mesh,
    shadow,
    key,
    fill,
    new AmbientLight(0xff_ff_ff, 0.31),
  );

  const { body, end, points, step, world } = createRig();
  const curve = new CatmullRomCurve3(
    [
      ORIGIN.clone().add(new Vector3(0, 0.75, 0)),
      ...points.map(() => new Vector3()),
    ],
    false,
    "centripetal",
  );
  const stretchAxis = new Vector3();
  const pivot = new Vector3();
  const force = new Vector3();
  const grabbed = new Vector3();
  const arm = new Vector3();
  const pointSpeed = new Vector3();
  const bodyRotation = new Quaternion();
  const linear = new Vector3();
  const angular = new Vector3();
  let drag: Drag | undefined;
  let frame = 0;
  let previous = 0;
  let accumulator = 0;
  let quiet = 0;
  let elapsed = 0;
  let disconnected = false;
  let width = 1;
  let height = 1;

  function simulate(now: number) {
    const placement = body.translation();
    bodyRotation.copy(body.rotation());
    linear.copy(body.linvel());
    angular.copy(body.angvel());
    body.resetForces(false);
    end.resetForces(false);
    body.resetTorques(false);

    // Rope joints put a hard upper bound on each link. A second, softer limit
    // stores energy in the webbing before it goes completely taut.
    applyWebbingTension(end, Boolean(drag));

    if (drag) {
      arm.copy(drag.local).applyQuaternion(bodyRotation);
      grabbed.copy(placement).add(arm);
      pointSpeed.crossVectors(angular, arm).add(linear);
      const age = Math.max(0, (now - drag.lastTime) / 1000);
      force.copy(drag.target).sub(grabbed).multiplyScalar(118);
      force.addScaledVector(drag.velocity, Math.exp(-age * 24) * 7);
      force.addScaledVector(pointSpeed, -12);
      body.addForceAtPoint(force.clampLength(0, 67), grabbed, true);
    }
    // A weak yaw spring makes the printed face recover without blocking flips.
    pivot.set(0, 0, 1).applyQuaternion(bodyRotation);
    body.addTorque({ x: 0, y: -pivot.x * 0.52, z: 0 }, false);
    world.step();
  }

  const bounds = new Box3();
  const screen = new Vector3();
  const worldCorners = Array.from({ length: 8 }, () => new Vector3());
  function draw() {
    badge.position.copy(body.translation());
    badge.quaternion.copy(body.rotation());
    badge.updateMatrixWorld(true);
    for (const [i, point] of points.entries()) {
      curve.points[i + 1].copy(point.translation());
    }
    // Terminate on the card's local attachment, not the lagging nearest sample.
    curve.points
      .at(-1)
      ?.copy(pivot.set(0, HOOK, 0).applyMatrix4(badge.matrixWorld));
    ribbon.paint(curve, badge.quaternion);
    shadow.position.set(
      badge.position.x + 0.31,
      badge.position.y - 0.24,
      badge.position.z - 0.67,
    );
    shadow.rotation.z = badge.rotation.z;

    bounds.setFromObject(badge);
    let left = width,
      right = 0,
      top = height,
      bottom = 0;
    for (const [i, corner] of worldCorners.entries()) {
      corner.set(
        i % 2 === 1 ? bounds.max.x : bounds.min.x,
        Math.floor(i / 2) % 2 === 1 ? bounds.max.y : bounds.min.y,
        i >= 4 ? bounds.max.z : bounds.min.z,
      );
      screen.copy(corner).project(camera);
      const x = ((1 + screen.x) * width) / 2;
      const y = ((1 - screen.y) * height) / 2;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const hitLeft = MathUtils.clamp(left, 0, width - Math.min(width, 32));
    const hitTop = MathUtils.clamp(top, 0, height - Math.min(height, 36));
    control.style.transform = `translate3d(${hitLeft}px,${hitTop}px,0)`;
    control.style.width = `${Math.min(width - hitLeft, Math.max(32, right - hitLeft))}px`;
    control.style.height = `${Math.min(height - hitTop, Math.max(36, bottom - hitTop))}px`;
    host.dataset.badgeY = badge.position.y.toFixed(3);
    host.dataset.badgeAngle = badge.rotation.z.toFixed(3);
    host.dataset.tension = Math.max(
      0,
      stretchAxis.copy(end.translation()).distanceTo(ORIGIN) - ROPE_REST,
    ).toFixed(3);
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    if (disconnected) {
      return;
    }
    const dt = previous ? Math.min((now - previous) / 1000, 0.04) : step;
    previous = now;
    elapsed += dt;
    accumulator += dt;
    while (accumulator >= step) {
      simulate(now);
      accumulator -= step;
    }
    draw();
    const moving =
      linear.copy(body.linvel()).lengthSq() +
      angular.copy(body.angvel()).lengthSq();
    quiet = moving < 0.000_55 ? quiet + dt : 0;
    if (!drag && (quiet > 0.62 || elapsed > 14)) {
      frame = 0;
      previous = 0;
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  function wake() {
    body.wakeUp();
    quiet = 0;
    elapsed = 0;
    if (!frame) {
      previous = 0;
      accumulator = 0;
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    // Keep the pass legible while leaving travel space on narrow screens.
    camera.zoom = Math.min(1, camera.aspect / 0.69);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    draw();
  }

  const ray = new Raycaster();
  const ndc = new Vector2();
  const target = new Vector3();
  function aim(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(ndc, camera);
  }
  function grab(event: PointerEvent) {
    if (drag || !event.isPrimary || event.button !== 0) {
      return;
    }
    aim(event);
    const [hit] = ray.intersectObject(badge, true);
    if (!hit) {
      return;
    }
    drag = {
      id: event.pointerId,
      lastTime: event.timeStamp,
      local: badge.worldToLocal(hit.point.clone()),
      plane: new Plane().setFromNormalAndCoplanarPoint(
        new Vector3(0, 0, 1),
        hit.point,
      ),
      target: hit.point.clone(),
      velocity: new Vector3(),
    };
    control.setPointerCapture(event.pointerId);
    host.dataset.dragging = "";
    wake();
  }
  function move(event: PointerEvent) {
    if (drag?.id !== event.pointerId) {
      return;
    }
    aim(event);
    if (!ray.ray.intersectPlane(drag.plane, target)) {
      return;
    }
    const extent = Math.max(0.8, (camera.aspect * 2.95) / camera.zoom - 0.38);
    target.x = MathUtils.clamp(target.x, -extent, extent);
    target.y = MathUtils.clamp(target.y, -3.2, 2.42);
    const dt = Math.max(0.01, (event.timeStamp - drag.lastTime) / 1000);
    drag.velocity.lerp(
      force
        .copy(target)
        .sub(drag.target)
        .multiplyScalar(1 / dt)
        .clampLength(0, 9),
      0.42,
    );
    drag.target.copy(target);
    drag.lastTime = event.timeStamp;
  }
  function release(event?: PointerEvent, zeroMomentum = false) {
    if (!drag || (event && event.pointerId !== drag.id)) {
      return;
    }
    const { id } = drag;
    drag = undefined;
    delete host.dataset.dragging;
    if (control.hasPointerCapture(id)) {
      control.releasePointerCapture(id);
    }
    if (zeroMomentum) {
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    wake();
  }

  const cancel = (event: PointerEvent) => release(event, true);
  function nudge(event: KeyboardEvent) {
    if (event.key === "Escape") {
      release(undefined, true);
      return;
    }
    const x =
      Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");
    const y =
      Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");
    if (x || y) {
      event.preventDefault();
      body.applyImpulse({ x: x * 1.9, y: y * 1.6, z: x * 0.22 }, true);
      wake();
    }
  }
  function activate(event: MouseEvent) {
    if (event.detail === 0) {
      body.applyImpulse({ x: 1.8, y: 0.25, z: 0.7 }, true);
      wake();
    }
  }
  function lose(event: Event) {
    event.preventDefault();
    onLost();
  }

  // Warm the settled pose before replacing the static fallback.
  for (let i = 0; i < 95; i++) {
    simulate(0);
  }
  resize();

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  control.addEventListener("pointerdown", grab);
  control.addEventListener("pointermove", move);
  control.addEventListener("pointerup", release);
  control.addEventListener("pointercancel", cancel);
  control.addEventListener("lostpointercapture", release);
  control.addEventListener("keydown", nudge);
  control.addEventListener("click", activate);
  canvas.addEventListener("webglcontextlost", lose);

  return () => {
    disconnected = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    control.removeEventListener("pointerdown", grab);
    control.removeEventListener("pointermove", move);
    control.removeEventListener("pointerup", release);
    control.removeEventListener("pointercancel", cancel);
    control.removeEventListener("lostpointercapture", release);
    control.removeEventListener("keydown", nudge);
    control.removeEventListener("click", activate);
    canvas.removeEventListener("webglcontextlost", lose);
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) {
        return;
      }
      node.geometry.dispose();
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const material of materials) {
        if (
          material instanceof MeshStandardMaterial ||
          material instanceof MeshBasicMaterial
        ) {
          material.map?.dispose();
        }
        material.dispose();
      }
    });
    reflections.dispose();
    renderer.dispose();
    world.free();
  };
}
