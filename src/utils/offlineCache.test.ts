import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { fetchJsonWithOfflineCache } from "./offlineCache";

describe("fetchJsonWithOfflineCache", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("returns live data without a cachedAt label when online", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ t: 1 }))));
    const r = await fetchJsonWithOfflineCache<{ t: number }>("k", "https://x");
    expect(r).toEqual({ data: { t: 1 } });
  });

  it("falls back to the last good response, labelled, when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ t: 1 }))));
    await fetchJsonWithOfflineCache("k", "https://x");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    const r = await fetchJsonWithOfflineCache<{ t: number }>("k", "https://x");
    expect(r.data).toEqual({ t: 1 });
    expect(r.cachedAt).toBeDefined();
  });

  it("still throws when offline with nothing cached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    await expect(fetchJsonWithOfflineCache("missing", "https://x")).rejects.toThrow();
  });
});
