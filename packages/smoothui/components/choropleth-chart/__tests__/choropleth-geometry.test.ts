import { chartColorVar } from "@repo/smoothui/components/chart";
import { geoMercator, geoPath } from "d3-geo";
import { describe, expect, it } from "vitest";
import {
  type ChoroplethFeatureData,
  cameraForBounds,
  cameraForPoint,
  cameraFromMatrix,
  circlesPath,
  defaultFeatureName,
  defaultFeatureValue,
  edgeFadeFactor,
  featureKey,
  IDENTITY_CAMERA,
  keyboardOrder,
  largestPart,
  lerpCamera,
  resolveChoroplethColor,
  sameCamera,
  zoomCameraAround,
} from "../choropleth-geometry";
import { choroplethMessages } from "../choropleth-messages";

function feature(
  properties: Record<string, unknown> | null,
  id?: string | number,
): ChoroplethFeatureData {
  return { geometry: null, id, properties, type: "Feature" };
}

describe("resolveChoroplethColor", () => {
  it("maps roles to their variable", () => {
    expect(resolveChoroplethColor("chart-2")).toBe(chartColorVar("chart-2"));
  });

  it("keeps chart scale steps", () => {
    const step = "color-mix(in oklab, var(--chart-1) 50%, var(--color-muted))";
    expect(resolveChoroplethColor(step)).toBe(step);
  });

  it("falls back for anything else", () => {
    expect(resolveChoroplethColor("#ff0000")).toBe(chartColorVar("chart-1"));
    expect(resolveChoroplethColor(null, "chart-3")).toBe(
      chartColorVar("chart-3"),
    );
    expect(resolveChoroplethColor(undefined)).toBe(chartColorVar("chart-1"));
  });
});

describe("feature readers", () => {
  it("keys by properties.id, then feature.id, then position", () => {
    expect(featureKey(feature({ id: "es" }, "x"), 0)).toBe("es");
    expect(featureKey(feature({}, 7), 0)).toBe("7");
    expect(featureKey(feature({ id: "" }), 2)).toBe("feature-2");
    expect(featureKey(feature(null), 3)).toBe("feature-3");
  });

  it("names by properties.name, then id, then position", () => {
    expect(defaultFeatureName(feature({ name: "Spain" }), 0)).toBe("Spain");
    expect(defaultFeatureName(feature({ id: "es", name: "" }), 0)).toBe("es");
    expect(defaultFeatureName(feature(null, 9), 0)).toBe("9");
    expect(defaultFeatureName(feature(null), 4)).toBe("5");
  });

  it("reads finite numeric values only", () => {
    expect(defaultFeatureValue(feature({ value: 3 }))).toBe(3);
    expect(defaultFeatureValue(feature({ value: " 4.5 " }))).toBe(4.5);
    expect(defaultFeatureValue(feature({ value: "  " }))).toBeNull();
    expect(defaultFeatureValue(feature({ value: "abc" }))).toBeNull();
    expect(defaultFeatureValue(feature({ value: Number.NaN }))).toBeNull();
    expect(defaultFeatureValue(feature({ value: true }))).toBeNull();
    expect(defaultFeatureValue(feature(null))).toBeNull();
  });
});

describe("keyboardOrder", () => {
  it("sorts by column, then row, then data order, with undrawable last", () => {
    expect(
      keyboardOrder([
        [Number.NaN, 0],
        [10, 5],
        [1, 9],
        [1.2, 2],
        [10, 5],
        [5, Number.NaN],
      ]),
    ).toEqual([3, 2, 1, 4, 0, 5]);
  });

  it("handles an empty list", () => {
    expect(keyboardOrder([])).toEqual([]);
  });
});

describe("largestPart", () => {
  const path = geoPath(geoMercator());

  it("returns the feature itself unless it is a MultiPolygon", () => {
    const f = feature({});
    expect(largestPart(f, path)).toBe(f);
  });

  it("picks the polygon with the largest projected area", () => {
    const small = [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ];
    const big = [
      [
        [10, 10],
        [10, 20],
        [20, 20],
        [20, 10],
        [10, 10],
      ],
    ];
    const multi: ChoroplethFeatureData = {
      geometry: { coordinates: [small, big], type: "MultiPolygon" },
      properties: {},
      type: "Feature",
    };
    expect(largestPart(multi, path)).toEqual({
      coordinates: big,
      type: "Polygon",
    });
  });
});

describe("cameras", () => {
  it("frames bounds within the zoom limits", () => {
    const camera = cameraForBounds(
      [
        [0, 0],
        [100, 50],
      ],
      400,
      200,
      10,
    );
    expect(camera.k).toBeCloseTo(3.4);
    expect(camera.x).toBeCloseTo(200 - 3.4 * 50);
    expect(camera.y).toBeCloseTo(100 - 3.4 * 25);
    expect(
      cameraForBounds(
        [
          [0, 0],
          [0, 0],
        ],
        400,
        200,
        6,
      ).k,
    ).toBe(6);
    expect(
      cameraForBounds(
        [
          [0, 0],
          [1000, 1000],
        ],
        400,
        200,
        6,
      ).k,
    ).toBe(1);
  });

  it("centres a point", () => {
    expect(cameraForPoint([10, 20], 200, 100, 2)).toEqual({
      k: 2,
      x: 80,
      y: 10,
    });
  });

  it("zooms around a screen point and clamps the scale", () => {
    expect(zoomCameraAround(IDENTITY_CAMERA, 2, [100, 50], 0.5, 4)).toEqual({
      k: 2,
      x: -100,
      y: -50,
    });
    expect(zoomCameraAround(IDENTITY_CAMERA, 100, [0, 0], 0.5, 4).k).toBe(4);
    expect(zoomCameraAround(IDENTITY_CAMERA, 0.01, [0, 0], 0.5, 4).k).toBe(0.5);
  });

  it("reads the matrix form", () => {
    expect(cameraFromMatrix(undefined)).toBe(IDENTITY_CAMERA);
    expect(cameraFromMatrix({})).toEqual({ k: 1, x: 0, y: 0 });
    expect(cameraFromMatrix({ scaleY: 3 })).toEqual({ k: 3, x: 0, y: 0 });
    expect(
      cameraFromMatrix({ scaleX: 2, scaleY: 5, translateX: 4, translateY: 6 }),
    ).toEqual({ k: 2, x: 4, y: 6 });
  });

  it("compares cameras with a tolerance", () => {
    expect(sameCamera(IDENTITY_CAMERA, { k: 1.0001, x: 0.2, y: -0.2 })).toBe(
      true,
    );
    expect(sameCamera(IDENTITY_CAMERA, { k: 1.1, x: 0, y: 0 })).toBe(false);
    expect(sameCamera(IDENTITY_CAMERA, { k: 1, x: 1, y: 0 })).toBe(false);
    expect(sameCamera(IDENTITY_CAMERA, { k: 1, x: 0, y: 1 })).toBe(false);
  });

  it("interpolates the scale geometrically", () => {
    const a = { k: 1, x: 0, y: 0 };
    const b = { k: 4, x: 30, y: 60 };
    expect(lerpCamera(a, b, 0)).toEqual(a);
    expect(lerpCamera(a, b, 1)).toEqual(b);
    const mid = lerpCamera(a, b, 0.5);
    expect(mid.k).toBeCloseTo(2);
    expect(mid.x).toBeCloseTo(10);
    expect(mid.y).toBeCloseTo(20);
    const flat = lerpCamera(a, { k: 1, x: 10, y: 0 }, 0.5);
    expect(flat).toEqual({ k: 1, x: 5, y: 0 });
  });
});

describe("drawing helpers", () => {
  it("writes one circle subpath per dot", () => {
    expect(circlesPath([[5, 5]], 0)).toBe("");
    expect(
      circlesPath(
        [
          [5, 5],
          [10, 0],
        ],
        1,
      ),
    ).toBe(
      "M4,5a1,1 0 1,0 2,0a1,1 0 1,0 -2,0M9,0a1,1 0 1,0 2,0a1,1 0 1,0 -2,0",
    );
  });

  it("fades points near the edges", () => {
    expect(edgeFadeFactor(0, 50, 100, 100, 0)).toBe(1);
    expect(edgeFadeFactor(50, 50, 100, 100, 0.1)).toBe(1);
    expect(edgeFadeFactor(5, 50, 100, 100, 0.1)).toBeCloseTo(0.5);
    expect(edgeFadeFactor(50, 98, 100, 100, 0.1)).toBeCloseTo(0.2);
    expect(edgeFadeFactor(-5, 50, 100, 100, 0.1)).toBe(0);
  });
});

describe("choroplethMessages", () => {
  it("has English defaults", () => {
    expect(choroplethMessages).toMatchObject({
      map: "Map",
      noData: "No data",
      value: "Value",
    });
    expect(choroplethMessages.mapKeyboardHint).toContain("arrow keys");
  });
});
