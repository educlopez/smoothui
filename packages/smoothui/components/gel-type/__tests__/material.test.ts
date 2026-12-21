import { afterEach, describe, expect, it, vi } from "vitest";
import { createMaterial, type GelLayer } from "../material";

function fakeRenderer() {
  const gl = {
    activeTexture: vi.fn(),
    attachShader: vi.fn(),
    bindBuffer: vi.fn(),
    bindFramebuffer: vi.fn(),
    bindTexture: vi.fn(),
    bindVertexArray: vi.fn(),
    blendEquation: vi.fn(),
    bufferData: vi.fn(),
    checkFramebufferStatus: vi.fn(() => 1),
    clear: vi.fn(),
    clearColor: vi.fn(),
    compileShader: vi.fn(),
    createBuffer: vi.fn(() => ({})),
    createFramebuffer: vi.fn(() => ({})),
    createProgram: vi.fn(() => ({})),
    createShader: vi.fn(() => ({})),
    createTexture: vi.fn(() => ({})),
    createVertexArray: vi.fn(() => ({})),
    deleteBuffer: vi.fn(),
    deleteFramebuffer: vi.fn(),
    deleteProgram: vi.fn(),
    deleteShader: vi.fn(),
    deleteTexture: vi.fn(),
    deleteVertexArray: vi.fn(),
    disable: vi.fn(),
    drawArrays: vi.fn(),
    drawArraysInstanced: vi.fn(),
    enable: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    FRAMEBUFFER_COMPLETE: 1,
    framebufferTextureLayer: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getShaderParameter: vi.fn(() => true),
    getUniformLocation: vi.fn(),
    linkProgram: vi.fn(),
    shaderSource: vi.fn(),
    texImage3D: vi.fn(),
    texParameteri: vi.fn(),
    uniform1f: vi.fn(),
    uniform1i: vi.fn(),
    uniform2f: vi.fn(),
    uniform3fv: vi.fn(),
    useProgram: vi.fn(),
    vertexAttribDivisor: vi.fn(),
    vertexAttribPointer: vi.fn(),
    viewport: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    gl as unknown as WebGL2RenderingContext,
  );
  return gl;
}

const origin = { x: 0, y: 0 };

function stroke(): GelLayer {
  const segments = Float32Array.of(20, 50, 80, 50);
  return {
    anchor: origin,
    count: 1,
    pose: segments.slice(),
    pull: origin,
    revision: 0,
    segments,
    tint: [1, 0.4, 0.5],
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Gel Type material", () => {
  it("redraws only dirty distance layers and always composites the glass", () => {
    const gl = fakeRenderer();
    const canvas = document.createElement("canvas");
    const material = createMaterial(canvas);
    if (!material) {
      throw new Error("Missing gel material");
    }
    const layers = [stroke(), stroke()];
    const draw = (width = 1) =>
      material.draw(layers, 124, width, origin, [1, 1, 1], 0.34);
    expect(draw()).toBe(true);
    expect(gl.drawArraysInstanced).toHaveBeenCalledTimes(2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);

    expect(draw()).toBe(true);
    expect(gl.drawArraysInstanced).toHaveBeenCalledTimes(2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);

    layers[0].revision++;
    layers[0].pull = { x: 4, y: 6 };
    expect(draw()).toBe(true);
    expect(gl.drawArraysInstanced).toHaveBeenCalledTimes(3);

    expect(draw(1.2)).toBe(true);
    expect(gl.drawArraysInstanced).toHaveBeenCalledTimes(5);

    material.destroy();
    expect(gl.deleteTexture).toHaveBeenCalledOnce();
    expect(gl.deleteFramebuffer).toHaveBeenCalledOnce();
    expect(gl.deleteProgram).toHaveBeenCalledTimes(2);
  });

  it("declines the WebGL frame when its distance framebuffer is incomplete", () => {
    const gl = fakeRenderer();
    gl.checkFramebufferStatus.mockReturnValue(0);
    const material = createMaterial(document.createElement("canvas"));
    expect(material?.draw([stroke()], 124, 1, origin, [1, 1, 1], 0.34)).toBe(
      false,
    );
    expect(gl.drawArrays).not.toHaveBeenCalled();
    material?.destroy();
  });

  it("deletes partially allocated resources when shader linking fails", () => {
    const gl = fakeRenderer();
    gl.getProgramParameter.mockReturnValue(false);
    expect(createMaterial(document.createElement("canvas"))).toBeNull();
    expect(gl.deleteShader).toHaveBeenCalledTimes(4);
    expect(gl.deleteTexture).toHaveBeenCalledOnce();
  });
});
