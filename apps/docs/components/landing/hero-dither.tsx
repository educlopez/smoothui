"use client";

import { useReducedMotion } from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";

const CELL_CSS_PX = 2;

const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform sampler2D uBayer;
uniform vec2 uResolution;
uniform float uTime;
uniform float uCell;
uniform float uInteractive;
uniform float uPhotoGrain;
uniform vec2 uPhotoSize;
uniform vec2 uPointer;
uniform float uHover;
uniform vec2 uOrigin;
uniform float uAge;
uniform vec3 uSurface;
uniform vec3 uBrand;

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec2 uv = (cell * uCell + uCell * 0.5) / uResolution;
  vec2 aspect = uResolution / max(1.0, min(uResolution.x, uResolution.y));
  vec2 delta = (uv - uPointer) * aspect;
  float dist = length(delta);
  float nearPointer = exp(-dist * dist * 11.0) * uHover;
  vec2 displacement = -delta * nearPointer * (0.32 + sin(dist * 27.0) * 0.21);
  vec2 fromOrigin = (uv - uOrigin) * aspect;
  float radius = length(fromOrigin);
  float ring = radius - uAge * 1.65;
  float envelope = exp(-ring * ring * 75.0) * clamp(1.0 - uAge, 0.0, 1.0);
  float wake = sin(ring * 29.0) * envelope;
  displacement += fromOrigin / max(radius, 0.015) * wake * 0.064;

  float viewAspect = uResolution.x / uResolution.y;
  float imageAspect = uPhotoSize.x / max(1.0, uPhotoSize.y);
  vec2 cover = min(vec2(viewAspect / imageAspect, imageAspect / viewAspect), 1.0);
  vec2 frame = vec2((uv.x - 0.5) * cover.x + 0.5, uv.y * cover.y);
  vec2 refracted = frame + displacement / aspect * cover;
  vec3 color = texture2D(uTex, mix(uv, refracted, max(uInteractive, uPhotoGrain))).rgb;
  color *= 1.0 + uInteractive * (nearPointer * 0.14 + max(wake, 0.0) * 0.17);
  float lum = dot(color, vec3(0.2126, 0.7152, 0.0722));
  float wave = sin(cell.x * 0.042 + uTime) * 0.55
    + cos(cell.y * 0.036 - uTime * 0.72) * 0.45;
  float sweep = sin(uv.x * 11.0 + uv.y * 22.0 - uTime * 2.2);
  float movingGrain = mix(wave * 0.2, wave * 0.10 + sweep * 0.15, uPhotoGrain);
  float value = clamp(lum * 0.74 + movingGrain + 0.06, 0.0, 1.0);
  float threshold = texture2D(uBayer, (mod(cell, 4.0) + 0.5) / 4.0).r;
  float bit = step(threshold, value);
  vec3 shade = mix(color * 0.72, min(color * 1.14, vec3(1.0)), bit);
  float side = smoothstep(0.13, 0.49, abs(uv.x - 0.5));
  float down = 1.0 - uv.y;
  float lift = smoothstep(0.36, 0.68, down);
  vec3 backdrop = mix(uSurface, shade, clamp(lift * 0.42 + side * 0.20, 0.0, 0.7));

  float ribbon = down + sin(uv.x * 7.0) * 0.065 - (uv.x - 0.5) * 0.21;
  float phase = (ribbon + displacement.y / aspect.y + wake * 0.032) * 43.0;
  float edge = 1.0 - smoothstep(0.035, 0.145, abs(fract(phase) - 0.5));
  float halo = exp(-abs(ribbon - 0.33) * 5.0) * side;
  float light = halo * (0.12 + edge * 0.39) + nearPointer * side * 0.15;
  backdrop = mix(backdrop, uBrand, clamp(light, 0.0, 0.52));
  gl_FragColor = vec4(mix(shade, backdrop, uInteractive), 1.0);
}
`;

const images = new Map<string, HTMLImageElement>();

const REMOTE_URL_REGEX = /^https?:\/\//i;

const loadImage = (src: string) => {
  const cached = images.get(src);
  if (cached) {
    return cached;
  }
  const image = new Image();
  image.decoding = "async";
  // Remote scenes (ImageKit) need CORS for WebGL texImage2D.
  if (REMOTE_URL_REGEX.test(src)) {
    image.crossOrigin = "anonymous";
  }
  image.src = src;
  images.set(src, image);
  return image;
};

const compile = (
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null => {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

interface HeroDitherProps {
  height: number;
  interactionRef?: RefObject<HTMLElement | null>;
  onFallback?: () => void;
  photoGrain?: boolean;
  src: string;
  width: number;
}

export const HeroDither = ({
  height,
  interactionRef,
  onFallback,
  photoGrain = false,
  src,
  width,
}: HeroDitherProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const reduceRef = useRef(shouldReduceMotion === true);
  const sizeRef = useRef({ height, width });
  const fallbackRef = useRef(onFallback);
  const paintRef = useRef<(() => void) | null>(null);
  fallbackRef.current = onFallback;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      fallbackRef.current?.();
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERT);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = vertex && fragment ? gl.createProgram() : null;
    if (!(vertex && fragment && program)) {
      fallbackRef.current?.();
      return;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      fallbackRef.current?.();
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const bayer = gl.createTexture();
    const imageTexture = gl.createTexture();
    const resolution = gl.getUniformLocation(program, "uResolution");
    const cell = gl.getUniformLocation(program, "uCell");
    const time = gl.getUniformLocation(program, "uTime");
    const position = gl.getAttribLocation(program, "aPos");
    const interaction = interactionRef?.current;
    const interactive = gl.getUniformLocation(program, "uInteractive");
    const grain = gl.getUniformLocation(program, "uPhotoGrain");
    const photoSize = gl.getUniformLocation(program, "uPhotoSize");
    const pointer = gl.getUniformLocation(program, "uPointer");
    const hover = gl.getUniformLocation(program, "uHover");
    const origin = gl.getUniformLocation(program, "uOrigin");
    const age = gl.getUniformLocation(program, "uAge");
    const themeSurface = gl.getUniformLocation(program, "uSurface");
    const themeBrand = gl.getUniformLocation(program, "uBrand");
    const colorChip = document.createElement("canvas");
    colorChip.width = 1;
    colorChip.height = 1;
    const swatch = interaction
      ? colorChip.getContext("2d", { willReadFrequently: true })
      : null;
    const colorAt = (tokens: CSSStyleDeclaration, token: string) => {
      if (!swatch) {
        return [0, 0, 0];
      }
      swatch.clearRect(0, 0, 1, 1);
      swatch.fillStyle = tokens.getPropertyValue(token).trim();
      swatch.fillRect(0, 0, 1, 1);
      const { data } = swatch.getImageData(0, 0, 1, 1);
      return [data[0] / 255, data[1] / 255, data[2] / 255];
    };
    let paletteDirty = true;
    let targetX = 0.5;
    let targetY = 0.5;
    let x = targetX;
    let y = targetY;
    let inside = false;
    let strength = 0;
    let pulseX = 0.5;
    let pulseY = 0.5;
    let pulseAt = Number.NEGATIVE_INFINITY;

    const bind = () => {
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGLRenderingContext.useProgram is not a React hook.
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bayer);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.LUMINANCE,
        4,
        4,
        0,
        gl.LUMINANCE,
        gl.UNSIGNED_BYTE,
        new Uint8Array(
          BAYER_4.map((value) => Math.round(((value + 0.5) / 16) * 255)),
        ),
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program, "uTex"), 0);
      gl.uniform1i(gl.getUniformLocation(program, "uBayer"), 1);
      gl.uniform1f(cell, 1);
      gl.uniform1f(interactive, interaction ? 1 : 0);
      gl.uniform1f(grain, photoGrain ? 1 : 0);
    };

    let frame = 0;
    let stopped = false;
    let visible = true;
    let uploaded = false;
    let source: HTMLImageElement | null = null;
    const started = performance.now();

    const fit = () => {
      const nextWidth = Math.max(
        1,
        Math.round(sizeRef.current.width / CELL_CSS_PX),
      );
      const nextHeight = Math.max(
        1,
        Math.round(sizeRef.current.height / CELL_CSS_PX),
      );
      const resized =
        canvas.width !== nextWidth || canvas.height !== nextHeight;
      if (resized) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        bind();
        if (source) {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, imageTexture);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            source,
          );
        }
      }
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGLRenderingContext.useProgram is not a React hook.
      gl.useProgram(program);
      gl.viewport(0, 0, nextWidth, nextHeight);
      gl.uniform2f(resolution, nextWidth, nextHeight);
    };

    const draw = (now: number) => {
      if (stopped || !uploaded) {
        return;
      }
      fit();
      if (interaction && paletteDirty) {
        const tokens = getComputedStyle(interaction);
        gl.uniform3fv(themeSurface, colorAt(tokens, "--color-background"));
        gl.uniform3fv(themeBrand, colorAt(tokens, "--color-brand"));
        paletteDirty = false;
      }
      const reduced = reduceRef.current;
      const seconds = reduced || interaction ? 0 : (now - started) / 1000;
      const elapsed = Math.min(1, (now - pulseAt) / 1000);
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;
      strength += ((inside && !reduced ? 1 : 0) - strength) * 0.2;
      if (source) {
        gl.uniform2f(photoSize, source.naturalWidth, source.naturalHeight);
      }
      gl.uniform2f(pointer, x, y);
      gl.uniform1f(hover, reduced ? 0 : strength);
      gl.uniform2f(origin, pulseX, pulseY);
      gl.uniform1f(age, reduced ? 1 : elapsed);
      gl.uniform1f(time, seconds * 0.85);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.style.opacity = "1";
      const keepPainting =
        !reduced &&
        visible &&
        document.visibilityState === "visible" &&
        (!interaction ||
          elapsed < 1 ||
          Math.abs(Number(inside) - strength) > 0.002 ||
          (inside && Math.abs(x - targetX) + Math.abs(y - targetY) > 0.0005));
      if (keepPainting) {
        frame = requestAnimationFrame(draw);
      }
    };

    const wake = () => {
      if (stopped || reduceRef.current || !visible) {
        return;
      }
      if (document.visibilityState !== "visible") {
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };

    const track = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      targetX = Math.max(
        0,
        Math.min(1, (event.clientX - bounds.left) / bounds.width),
      );
      targetY = Math.max(
        0,
        Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height),
      );
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reduceRef.current) {
        return;
      }
      track(event);
      if (!inside && strength < 0.002) {
        x = targetX;
        y = targetY;
      }
      inside = true;
      wake();
    };
    const onLeave = () => {
      inside = false;
      wake();
    };
    const onPress = (event: PointerEvent) => {
      if (
        reduceRef.current ||
        event.button !== 0 ||
        event.pointerType === "touch" ||
        (event.target instanceof Element &&
          event.target.closest(
            "a, button, input, [role=button], [role=tab], [role=slider]",
          ))
      ) {
        return;
      }
      track(event);
      pulseX = targetX;
      pulseY = targetY;
      pulseAt = performance.now();
      wake();
    };
    const onLoss = () => {
      cancelAnimationFrame(frame);
      stopped = true;
      canvas.style.opacity = "0";
      fallbackRef.current?.();
    };
    const themeObserver = interaction
      ? new MutationObserver(() => {
          paletteDirty = true;
          if (reduceRef.current) {
            paintRef.current?.();
          } else {
            wake();
          }
        })
      : null;
    themeObserver?.observe(document.documentElement, {
      attributeFilter: ["class", "style"],
      attributes: true,
    });
    interaction?.addEventListener("pointermove", onMove, { passive: true });
    interaction?.addEventListener("pointerleave", onLeave);
    interaction?.addEventListener("pointerdown", onPress, { passive: true });
    canvas.addEventListener("webglcontextlost", onLoss);

    const onVisibility = () => {
      wake();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) {
        wake();
      } else {
        cancelAnimationFrame(frame);
      }
    });
    observer.observe(canvas);

    const upload = () => {
      if (stopped) {
        return;
      }
      const image = loadImage(src);
      if (image.naturalWidth < 1) {
        return;
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      bind();
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      uploaded = true;
      source = image;
      draw(performance.now());
    };

    paintRef.current = () => {
      cancelAnimationFrame(frame);
      draw(performance.now());
    };

    const image = loadImage(src);
    const onError = () => fallbackRef.current?.();
    if (image.complete && image.naturalWidth > 0) {
      upload();
    } else {
      image.addEventListener("load", upload, { once: true });
      image.addEventListener("error", onError, { once: true });
    }

    return () => {
      stopped = true;
      paintRef.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      themeObserver?.disconnect();
      interaction?.removeEventListener("pointermove", onMove);
      interaction?.removeEventListener("pointerleave", onLeave);
      interaction?.removeEventListener("pointerdown", onPress);
      canvas.removeEventListener("webglcontextlost", onLoss);
      image.removeEventListener("error", onError);
      image.removeEventListener("load", upload);
      gl.deleteTexture(imageTexture);
      gl.deleteTexture(bayer);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [interactionRef, photoGrain, src]);

  useLayoutEffect(() => {
    reduceRef.current = shouldReduceMotion === true;
    sizeRef.current = { height, width };
    paintRef.current?.();
  }, [height, shouldReduceMotion, width]);

  return (
    <canvas
      aria-hidden
      className="absolute inset-0 h-full w-full opacity-0 [image-rendering:pixelated]"
      data-hero-refraction={interactionRef ? "" : undefined}
      data-hero-grain={photoGrain ? "" : undefined}
      ref={canvasRef}
    />
  );
};
