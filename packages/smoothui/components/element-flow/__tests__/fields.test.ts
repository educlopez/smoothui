import { LinearFilter, RepeatWrapping, RGBAFormat } from "three";
import { expect, it } from "vitest";
import { createField } from "../fields";

it.each([
  ["water", 64],
  ["fire", 96],
  ["earth", 32],
  ["air", 32],
] as const)(
  "builds a tileable, nonuniform RGBA volume for %s",
  (material, size) => {
    const field = createField(material);
    try {
      const { image } = field;
      expect([image.width, image.height, image.depth]).toEqual([
        size,
        size,
        size,
      ]);
      expect(image.data).toHaveLength(size ** 3 * 4);
      expect(field.format).toBe(RGBAFormat);
      expect(field.minFilter).toBe(LinearFilter);
      expect([field.wrapS, field.wrapT, field.wrapR]).toEqual(
        new Array(3).fill(RepeatWrapping),
      );
      const { data } = image;
      if (!(data instanceof Uint8Array)) {
        throw new Error("Missing byte texture");
      }
      for (let channel = 0; channel < 4; channel++) {
        const samples = new Set<number>();
        for (let i = channel; i < data.length; i += 4 * 991) {
          samples.add(data[i]);
        }
        expect(samples.size).toBeGreaterThan(3);
      }
    } finally {
      field.dispose();
    }
  },
);
