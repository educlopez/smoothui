import { describe, expect, it } from "vitest";
import baseline from "../catalogue-badges/baseline.json";
import { createCatalogueBadges } from "../catalogue-badges/model";
import ledger from "../catalogue-badges/updates.json";

const SHA = /^[a-f0-9]{40}$/;

describe("catalogue release badges", () => {
  const beforeRelease = {
    previousMain: "old",
    slugs: ["dock", "flex-reel"],
    updateIds: [],
  };

  it("adds new components automatically while leaving unmarked changes alone", () => {
    const badge = createCatalogueBadges(beforeRelease, {});
    expect(badge("meadow-type")).toBe("New");
    expect(badge("dock")).toBeUndefined();
  });

  it("drops New once an entry stops being recent", () => {
    const badge = createCatalogueBadges(
      beforeRelease,
      { "meadow-polish": ["meadow-type"] },
      [],
      (slug) => slug === "piers",
    );
    expect(badge("piers")).toBe("New");
    expect(badge("meadow-type")).toBe("Updated");
    expect(badge("harbour")).toBeUndefined();
  });

  it("accumulates small releases and keeps New ahead of Updated", () => {
    const first = createCatalogueBadges(beforeRelease, {
      "flex-lens": ["flex-reel"],
    });
    const second = createCatalogueBadges(beforeRelease, {
      "dock-touch": ["dock", "meadow-type"],
      "flex-lens": ["flex-reel"],
    });
    expect(first("flex-reel")).toBe("Updated");
    expect(second("flex-reel")).toBe("Updated");
    expect(second("dock")).toBe("Updated");
    expect(second("meadow-type")).toBe("New");
  });

  it("rotates away published badges and preserves updates arriving with the featured release", () => {
    const next = {
      previousMain: "next",
      slugs: ["dock", "flex-reel", "meadow-type"],
      updateIds: ["flex-lens", "meadow-polish"],
    };
    const badge = createCatalogueBadges(next, {
      "dock-touch": ["dock"],
      "flex-lens": ["flex-reel"],
      "meadow-polish": ["meadow-type"],
    });
    expect(badge("flex-reel")).toBeUndefined();
    expect(badge("meadow-type")).toBeUndefined();
    expect(badge("dock")).toBe("Updated");
    expect(badge("piers")).toBe("New");
  });

  it("keeps historical slugs and user-facing updates across chained renames", () => {
    const badge = createCatalogueBadges(
      beforeRelease,
      { "dock-touch": ["dock"] },
      [
        ["dock", "spring-dock"],
        ["spring-dock", "magnetic-dock"],
      ],
    );
    expect(badge("magnetic-dock")).toBe("Updated");
  });

  it("checks the committed snapshot and ledger consistency", () => {
    expect(baseline.previousMain).toMatch(SHA);
    expect(baseline.slugs.length).toBeGreaterThan(0);
    expect(new Set(baseline.slugs).size).toBe(baseline.slugs.length);
    for (const id of baseline.updateIds) {
      expect(Object.hasOwn(ledger, id), id).toBe(true);
    }
  });
});
