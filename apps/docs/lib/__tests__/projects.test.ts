import { FALLBACK_PROJECTS, getProjects } from "@docs/lib/projects";
import { afterEach, describe, expect, it, vi } from "vitest";

const realFetch = globalThis.fetch;

describe("getProjects", () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
    vi.useRealTimers();
  });

  it("uses the built-in list when the source never answers", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    globalThis.fetch = ((_: string, init: RequestInit) => {
      ({ signal } = init);
      return new Promise<Response>(() => undefined);
    }) as unknown as typeof fetch;
    const result = getProjects();
    expect(signal?.aborted).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(await result).toEqual(FALLBACK_PROJECTS);
    expect(signal?.aborted).toBe(true);
  });

  it("lists the source's projects without this site", async () => {
    const other = { name: "Other", note: "A project", url: "https://a.dev" };
    const self = { name: "SmoothUI", note: "Us", url: "https://smoothui.dev" };
    globalThis.fetch = (() =>
      Promise.resolve(
        Response.json({ projects: [self, other] }),
      )) as unknown as typeof fetch;
    expect(await getProjects()).toEqual([other]);
  });
});
