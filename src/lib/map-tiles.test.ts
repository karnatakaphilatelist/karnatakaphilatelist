import { describe, expect, it, vi } from "vitest";
import { resolveTileSource } from "@/lib/map-tiles";

const respond = (status: number) =>
  vi.fn(async () => ({ status }) as Response) as unknown as typeof fetch;

describe("resolveTileSource", () => {
  it("uses our own tiles when the file can be read", async () => {
    for (const status of [200, 206]) {
      expect((await resolveTileSource(respond(status))).kind).toBe("vector");
    }
  });

  it("falls back to OpenStreetMap when the file is missing or refused", async () => {
    for (const status of [403, 404, 500]) {
      const source = await resolveTileSource(respond(status));
      expect(source.kind).toBe("raster");
    }
  });

  it("keeps our tiles when the check itself fails", async () => {
    const failing = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect((await resolveTileSource(failing)).kind).toBe("vector");
  });
});
