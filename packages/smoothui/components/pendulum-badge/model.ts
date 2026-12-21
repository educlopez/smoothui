import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from "three";
import { CARD_HEIGHT, CARD_WIDTH, HOOK } from "./rig";

export interface BadgeCopy {
  detail: string;
  firstName: string;
  lastName: string;
  serial: string;
}

export function readPalette(host: HTMLElement) {
  const css = getComputedStyle(host);
  const token = (name: string, fallback = css.color) =>
    css.getPropertyValue(`--color-${name}`).trim() || fallback;
  return {
    black: token("smooth-1000"),
    brand: token("brand"),
    ink: token("foreground"),
    paper: token("card", css.backgroundColor),
    silver: token("smooth-400"),
    thread: token("smooth-500"),
    white: token("smooth-50", css.backgroundColor),
  };
}
type Palette = ReturnType<typeof readPalette>;

function texture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Badge texture unavailable");
  }
  paint(ctx);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function colorFromCss(css: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new Color();
  }
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new Color(r / 255, g / 255, b / 255).convertSRGBToLinear();
}

function rounded(shape: Shape | Path, w: number, h: number, r: number, y = 0) {
  const x = -w / 2;
  const bottom = y - h / 2;
  const right = x + w;
  const top = bottom + h;
  shape.moveTo(x + r, bottom);
  shape.lineTo(right - r, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + r);
  shape.lineTo(right, top - r);
  shape.quadraticCurveTo(right, top, right - r, top);
  shape.lineTo(x + r, top);
  shape.quadraticCurveTo(x, top, x, top - r);
  shape.lineTo(x, bottom + r);
  shape.quadraticCurveTo(x, bottom, x + r, bottom);
}

function shell() {
  const outer = new Shape();
  rounded(outer, CARD_WIDTH, CARD_HEIGHT, 0.105);
  const slot = new Path();
  rounded(slot, 0.39, 0.115, 0.045, CARD_HEIGHT / 2 - 0.155);
  outer.holes.push(slot);
  return outer;
}

function inkTexture(copy: BadgeCopy, palette: Palette, isBack: boolean) {
  return texture(512, 730, (ctx) => {
    const stock = ctx.createLinearGradient(0, 0, 512, 730);
    stock.addColorStop(
      0,
      `color-mix(in srgb,${palette.paper} 94%,${palette.silver})`,
    );
    stock.addColorStop(0.43, palette.paper);
    stock.addColorStop(
      1,
      `color-mix(in srgb,${palette.paper} 84%,${palette.silver})`,
    );
    ctx.fillStyle = stock;
    ctx.fillRect(0, 0, 512, 730);
    ctx.strokeStyle = palette.silver;
    ctx.globalAlpha = 0.55;
    ctx.strokeRect(24, 24, 464, 682);
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.ink;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(isBack ? "ACCESS PASS" : "SMOOTHUI", 37, 137);
    ctx.textAlign = "right";
    ctx.fillText(copy.serial.toUpperCase(), 475, 137, 170);
    ctx.textAlign = "left";
    ctx.fillRect(37, 157, 438, 1);
    ctx.fillRect(37, 545, 438, 1);
    if (isBack) {
      ctx.font = "500 40px system-ui, sans-serif";
      ctx.fillText("Studio access", 37, 250);
      ctx.font = "20px monospace";
      ctx.fillText(copy.detail.toUpperCase(), 37, 298, 425);
      for (let i = 0; i < 53; i++) {
        const height = 50 + ((i * 13) % 35);
        ctx.fillRect(37 + i * 8, 460 - height, 2 + (i % 3), height);
      }
    } else {
      ctx.font = "italic 100px Georgia, serif";
      ctx.fillText(copy.firstName, 36, 342, 438);
      ctx.fillStyle = palette.brand;
      ctx.fillText(copy.lastName, 36, 442, 438);
      ctx.fillRect(37, 503, 60, 13);
      ctx.fillStyle = palette.ink;
      ctx.fillRect(100, 503, 81, 13);
      ctx.fillRect(184, 503, 21, 13);
    }
    ctx.font = "600 21px monospace";
    ctx.fillStyle = palette.ink;
    ctx.fillText(copy.detail.toUpperCase(), 37, 595, 430);
    ctx.font = "17px system-ui, sans-serif";
    ctx.fillText(isBack ? "RETURN TO THE STUDIO" : "STUDIO ACCESS", 37, 644);
  });
}

export function makeBadge(copy: BadgeCopy, palette: Palette) {
  const group = new Group();
  const shape = shell();
  const core = new ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.017,
    bevelThickness: 0.018,
    curveSegments: 8,
    depth: 0.075,
  });
  core.translate(0, 0, -0.0375);
  const plastic = new MeshPhysicalMaterial({
    clearcoat: 0.8,
    color: colorFromCss(palette.paper),
    roughness: 0.31,
  });
  group.add(new Mesh(core, plastic));
  for (const back of [false, true]) {
    const geometry = new ShapeGeometry(shape, 12);
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        uv.getX(i) / CARD_WIDTH + 0.5,
        uv.getY(i) / CARD_HEIGHT + 0.5,
      );
    }
    const print = new Mesh(
      geometry,
      new MeshBasicMaterial({
        map: inkTexture(copy, palette, back),
        toneMapped: false,
      }),
    );
    print.position.z = back ? -0.057 : 0.057;
    if (back) {
      print.rotateY(Math.PI);
    }
    group.add(print);
  }

  const steel = new MeshPhysicalMaterial({
    clearcoat: 0.8,
    color: colorFromCss(palette.silver),
    metalness: 0.9,
    roughness: 0.2,
  });
  const eyelet = new Mesh(new TorusGeometry(0.112, 0.02, 8, 28), steel);
  eyelet.scale.set(0.84, 1.55, 1);
  eyelet.position.set(0, HOOK - 0.09, 0.018);
  group.add(eyelet);
  const hook = new Mesh(
    new TorusGeometry(0.126, 0.027, 9, 36, Math.PI * 1.76),
    steel,
  );
  hook.scale.set(0.73, 1.17, 1);
  hook.rotation.set(0.45, Math.PI / 2 - 0.15, 0.25);
  hook.position.set(0, HOOK - 0.22, 0.046);
  group.add(hook);
  const gate = new Mesh(new BoxGeometry(0.041, 0.165, 0.042), steel);
  gate.position.set(0.048, HOOK - 0.22, 0.065);
  gate.rotation.z = -0.19;
  group.add(gate);
  const collar = new Mesh(new BoxGeometry(0.208, 0.047, 0.071), steel);
  collar.position.y = HOOK + 0.005;
  group.add(collar);
  const foldedWebbing = new Mesh(
    new BoxGeometry(0.194, 0.095, 0.047),
    new MeshStandardMaterial({
      color: colorFromCss(palette.ink),
      roughness: 0.9,
    }),
  );
  foldedWebbing.position.set(0, HOOK + 0.045, 0.006);
  group.add(foldedWebbing);
  return group;
}

export function makeWeave(palette: Palette) {
  return texture(128, 512, (ctx) => {
    ctx.fillStyle = palette.ink;
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = palette.thread;
    ctx.globalAlpha = 0.35;
    for (let x = 0; x < 128; x += 3) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = palette.thread;
      ctx.fillRect(0, y, 128, 1);
    }
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = palette.white;
    ctx.fillRect(8, 0, 2, 512);
    ctx.fillRect(118, 0, 2, 512);
    ctx.translate(74, 12);
    ctx.rotate(Math.PI / 2);
    ctx.font = "700 29px system-ui, sans-serif";
    ctx.fillText("SMOOTHUI", 18, 0);
    ctx.fillText("SMOOTHUI", 276, 0);
  });
}

export function makeShadow(palette: Palette) {
  const map = texture(128, 128, (ctx) => {
    const shade = ctx.createRadialGradient(64, 64, 7, 64, 64, 63);
    shade.addColorStop(0, palette.ink);
    shade.addColorStop(1, "transparent");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 128, 128);
  });
  return new Mesh(
    new PlaneGeometry(2.2, 3.15),
    new MeshStandardMaterial({
      depthWrite: false,
      map,
      opacity: 0.16,
      transparent: true,
    }),
  );
}
