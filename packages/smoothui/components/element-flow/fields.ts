// biome-ignore-all lint/suspicious/noBitwiseOperators: wrapping 64-cube addresses and unsigned LCG steps.
/*!
 * Adapted from TheOrcDev/4elements, apps/astra-6.3-max, 8a8064c8a951e30bb7f8f947e748db74b19308d0
 * https://github.com/TheOrcDev/4elements
 * MIT License
 *
 * Copyright (c) 2026 ElementBench contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import {
  Data3DTexture,
  LinearFilter,
  MathUtils,
  RepeatWrapping,
  RGBAFormat,
} from "three";

function configure(texture: Data3DTexture) {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.wrapR = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.format = RGBAFormat;
  texture.needsUpdate = true;
  return texture;
}
// A tileable spectrum of capillary waves. Store height and its three derivatives
// together so that the surface, splash and rear interface use the same flow.
function waveVolume() {
  const size = 64;
  const samples = new Float32Array(size ** 3);
  const sine = Float32Array.from({ length: size }, (_, phase) =>
    Math.sin((phase * Math.PI * 2) / size),
  );
  const waves = [
    [2, 4, 1],
    [1, -3, 5],
    [-2, 1, 4],
    [4, 2, -3],
    [-3, 4, 2],
    [4, 0, 3],
    [5, -2, 1],
    [3, 1, 4],
    [5, 2, 2],
    [0, -4, 2],
    [2, -5, -2],
    [1, 5, 2],
    [-4, 1, 2],
    [-2, -2, 5],
    [2, 2, 4],
    [3, -4, 1],
  ];
  waves.forEach(([a, b, c], k) => {
    let cursor = 0;
    for (let z = 0; z < size; z++) {
      for (let y = 0; y < size; y++) {
        const offset = b * y + c * z + k * k * 7;
        for (let x = 0; x < size; x++) {
          samples[cursor++] += sine[(a * x + offset) & 63] * 0.1;
        }
      }
    }
  });
  const data = new Uint8Array(samples.length * 4);
  const value = (x: number, y: number, z: number) =>
    samples[(x & 63) + ((y & 63) << 6) + ((z & 63) << 12)];
  const pack = (v: number) =>
    Math.round(127.5 + 127.5 * MathUtils.clamp(v, -1, 1));
  let i = 0;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        data[i++] = pack((value(x + 1, y, z) - value(x - 1, y, z)) * 1.6);
        data[i++] = pack((value(x, y + 1, z) - value(x, y - 1, z)) * 1.6);
        data[i++] = pack((value(x, y, z + 1) - value(x, y, z - 1)) * 1.6);
        data[i++] = pack(value(x, y, z));
      }
    }
  }
  const map = new Data3DTexture(data, size, size, size);
  return configure(map);
}

// Tile four octaves in one volume. The offset channels allow each trilinear
// fetch to return an independent vector field as well as a scalar density.
function noiseVolume() {
  const size = 96;
  const count = size ** 3;
  const data = new Uint8Array(count * 4);
  const field = new Float32Array(count);
  let seed = 41;
  for (let cells = 6, amp = 0.62; cells <= 48; cells *= 2, amp *= 0.48) {
    const grid = new Float32Array(cells ** 3);
    for (let i = 0; i < grid.length; i++) {
      seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
      grid[i] = seed / 4_294_967_296 - 0.5;
    }
    const base = new Int32Array(size);
    const next = new Int32Array(size);
    const blend = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const t = (i * cells) / size;
      base[i] = Math.floor(t);
      next[i] = (base[i] + 1) % cells;
      const f = t - base[i];
      blend[i] = f * f * (3 - 2 * f);
    }
    let i = 0;
    for (let z = 0; z < size; z++) {
      for (let y = 0; y < size; y++) {
        const a = (base[z] * cells + base[y]) * cells;
        const b = (base[z] * cells + next[y]) * cells;
        const c = (next[z] * cells + base[y]) * cells;
        const d = (next[z] * cells + next[y]) * cells;
        for (let x = 0; x < size; x++) {
          const u = base[x],
            v = next[x],
            f = blend[x];
          const p = grid[a + u] * (1 - f) + grid[a + v] * f;
          const q = grid[b + u] * (1 - f) + grid[b + v] * f;
          const r = grid[c + u] * (1 - f) + grid[c + v] * f;
          const s = grid[d + u] * (1 - f) + grid[d + v] * f;
          const lo = p * (1 - blend[y]) + q * blend[y];
          const hi = r * (1 - blend[y]) + s * blend[y];
          field[i++] += amp * (lo + (hi - lo) * blend[z]);
        }
      }
    }
  }
  const at = (x: number, y: number, z: number) =>
    (((z % size) * size + (y % size)) * size + (x % size)) * 4;
  let i = 0;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = Math.max(0, Math.min(255, 128 + field[i] * 285));
        data[i++ * 4] = value;
        data[at(x + 17, y + 85, z + 19) + 1] = value;
        data[at(x + 19, y + 71, z + 56) + 2] = value;
        data[at(x + 18, y + 64, z + 79) + 3] = value;
      }
    }
  }
  const texture = new Data3DTexture(data, size, size, size);
  return configure(texture);
}

function randomSource() {
  let state = 1799;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

// Cubic easing before the hardware interpolation gives the vapour and
// the fine filaments the same smooth, 3D flow field.
function flowTexture(random: () => number) {
  const tile = new Uint8Array(32 ** 3 * 4);
  for (let i = 0; i < tile.length; i++) {
    tile[i] = random() * 256;
  }
  const tex = new Data3DTexture(tile, 32, 32, 32);

  return configure(tex);
}

export function createField(material: string) {
  if (material === "water") {
    return waveVolume();
  }
  if (material === "fire") {
    return noiseVolume();
  }
  return flowTexture(randomSource());
}
