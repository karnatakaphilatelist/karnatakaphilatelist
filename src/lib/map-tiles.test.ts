import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: { maptilerKey: "abc" } }));

import { resolveTileConfig } from "@/lib/map-tiles";

const respond = (status: number) =>
  vi.fn(async () => ({ status }) as Response) as unknown as typeof fetch;

describe("resolveTileConfig", () => {
  it("keeps MapTiler when the key is accepted", async () => {
    const config = await resolveTileConfig(respond(200));
    expect(config.url).toContain("api.maptiler.com");
  });

  it("falls back to OpenStreetMap when the key is rejected", async () => {
    for (const status of [401, 402, 403, 429]) {
      const config = await resolveTileConfig(respond(status));
      expect(config.url).toContain("openstreetmap.org");
    }
  });

  it("keeps MapTiler when the check itself fails", async () => {
    const failing = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect((await resolveTileConfig(failing)).url).toContain("api.maptiler.com");
  });
});
