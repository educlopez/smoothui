import { afterEach, describe, expect, it, vi } from "vitest";
import {
  packEffectParams,
  SHADER_REVEAL_EFFECT_PARAMS,
  SHADER_REVEAL_EFFECTS,
  ShaderRevealRenderer,
  type ShaderRevealUniforms,
} from "../chart-shader-gl";
import { createGlStub, type GlStub } from "./gl-stub";

const canvasWith = (getContext: (id: string) => unknown): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.getContext = vi.fn(
    getContext,
  ) as unknown as HTMLCanvasElement["getContext"];
  return canvas;
};

const uniforms = (
  overrides: Partial<ShaderRevealUniforms> = {},
): ShaderRevealUniforms => ({
  band: 28,
  effect: "electric",
  front: 40,
  fx: packEffectParams("electric", undefined),
  halftone: 0,
  hover: 0,
  hoverRadius: 90,
  intensity: 1,
  lit: 0,
  palette: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ],
  pointer: [0, 0],
  series: false,
  time: 1,
  trail: 160,
  wash: 0.5,
  wobble: 36,
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
});

describe("packEffectParams", () => {
  it("fills defaults and pads to eight values", () => {
    const values = packEffectParams("aurora", undefined);
    expect(values).toHaveLength(8);
    expect(values.slice(0, 5)).toEqual(
      Object.values(SHADER_REVEAL_EFFECT_PARAMS.aurora).map((p) => p.default),
    );
    expect(values.slice(5)).toEqual([0, 0, 0]);
  });

  it("clamps values to their range and ignores non-finite ones", () => {
    const [bloom, bolts, jagged, lead] = packEffectParams("electric", {
      bloom: Number.NaN,
      bolts: 99,
      jagged: -3,
      lead: 120,
      unknown: 5,
    });
    expect(bloom).toBe(0.65);
    expect(bolts).toBe(6);
    expect(jagged).toBe(0);
    expect(lead).toBe(120);
  });

  it("knows every effect", () => {
    for (const effect of SHADER_REVEAL_EFFECTS) {
      expect(packEffectParams(effect, {})).toHaveLength(8);
    }
  });
});

describe("ShaderRevealRenderer.create", () => {
  it("returns null without WebGL", () => {
    expect(ShaderRevealRenderer.create(canvasWith(() => null))).toBeNull();
  });

  it("returns null when getContext throws", () => {
    const canvas = canvasWith(() => {
      throw new Error("blocked");
    });
    expect(ShaderRevealRenderer.create(canvas)).toBeNull();
  });

  it("falls back to experimental-webgl", () => {
    const gl = createGlStub();
    const canvas = canvasWith((id) =>
      id === "experimental-webgl" ? gl : null,
    );
    expect(ShaderRevealRenderer.create(canvas)).not.toBeNull();
  });

  it("returns null for a context that is not WebGL", () => {
    expect(
      ShaderRevealRenderer.create(canvasWith(() => ({ createShader: 1 }))),
    ).toBeNull();
  });

  it.each([
    ["no shader", { createShader: () => null }],
    ["a failed compile", { getShaderParameter: () => false }],
    ["no program", { createProgram: () => null }],
    ["a failed link", { getProgramParameter: () => false }],
    ["no buffer", { createBuffer: () => null }],
    ["no texture", { createTexture: () => null }],
  ])("returns null with %s", (_, overrides) => {
    const gl = createGlStub(overrides);
    expect(ShaderRevealRenderer.create(canvasWith(() => gl))).toBeNull();
  });
});

describe("ShaderRevealRenderer", () => {
  const build = () => {
    const gl = createGlStub();
    const renderer = ShaderRevealRenderer.create(
      canvasWith(() => gl),
    ) as ShaderRevealRenderer;
    return { gl, renderer };
  };

  it("uploads the quad and an empty chart texture when it is created", () => {
    const { gl } = build();
    expect(gl.bufferData).toHaveBeenCalledTimes(1);
    expect(gl.texImage2D).toHaveBeenCalledTimes(1);
    expect(gl.attachShader).toHaveBeenCalledTimes(2);
  });

  it("uploads the mask and the captured chart", () => {
    const { gl, renderer } = build();
    const source = document.createElement("canvas");
    renderer.setMask(source);
    renderer.setChart(source);
    expect(gl.texImage2D).toHaveBeenCalledTimes(3);
    expect(gl.pixelStorei).toHaveBeenCalledWith(
      gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,
      true,
    );
  });

  it("draws one frame with every uniform and caches their locations", () => {
    const { gl, renderer } = build();
    renderer.render(300, 150, uniforms());
    renderer.render(
      300,
      150,
      uniforms({ blend: "screen", capture: true, distort: 2, series: true }),
    );
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.uniform2f).toHaveBeenCalledWith(expect.anything(), 300, 150);
    // uEffect is the index of the effect.
    expect(gl.uniform1f).toHaveBeenCalledWith(expect.anything(), 2);
    const names = (gl.getUniformLocation as GlStub["getUniformLocation"]).mock
      .calls;
    expect(new Set(names.map((c) => c[1])).size).toBe(names.length);
  });

  it("frees its objects and loses the context only when asked", () => {
    const { gl, renderer } = build();
    renderer.dispose(false);
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
    expect(gl.loseContext).not.toHaveBeenCalled();
    renderer.dispose();
    expect(gl.loseContext).toHaveBeenCalledTimes(1);
  });

  it("releases the context once its canvas leaves the page", () => {
    vi.useFakeTimers();
    const { gl, renderer } = build();
    const attached = document.createElement("canvas");
    document.body.append(attached);
    renderer.releaseWhenDetached(attached);
    vi.runAllTimers();
    expect(gl.loseContext).not.toHaveBeenCalled();
    attached.remove();
    renderer.releaseWhenDetached(attached);
    vi.runAllTimers();
    expect(gl.loseContext).toHaveBeenCalledTimes(1);
  });
});
