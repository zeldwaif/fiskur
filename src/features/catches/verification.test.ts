import { describe, it, expect } from "vitest";
import { verifyCatch, distanceMeters, verificationReasons } from "./verification";

const harbour = { lat: 43.635, lng: -79.375 };
const taken = new Date("2026-07-14T06:30:00");

describe("distanceMeters", () => {
  it("matches the known Toronto to Hamilton distance (about 58 km)", () => {
    const km = distanceMeters(43.6532, -79.3832, 43.2557, -79.8711) / 1000;
    expect(km).toBeGreaterThan(55);
    expect(km).toBeLessThan(61);
  });
});

describe("verifyCatch", () => {
  it("verifies when photo GPS and time both agree with the log", () => {
    const v = verifyCatch({ exif: { ...harbour, takenAt: taken }, position: harbour, caughtAt: "2026-07-14T06:45:00" });
    expect(v.level).toBe("verified");
    expect(v.distanceM).toBe(0);
  });

  it("flags a photo taken kilometres away as a mismatch", () => {
    const v = verifyCatch({ exif: { lat: 43.75, lng: -79.375, takenAt: taken }, position: harbour, caughtAt: "2026-07-14T06:45:00" });
    expect(v.level).toBe("mismatch");
    expect(v.location).toBe("mismatch");
  });

  it("flags a photo from a different day as a mismatch", () => {
    const v = verifyCatch({ exif: { ...harbour, takenAt: taken }, position: harbour, caughtAt: "2026-07-20T06:45:00" });
    expect(v.time).toBe("mismatch");
    expect(v.level).toBe("mismatch");
  });

  it("never treats missing EXIF as evidence of dishonesty", () => {
    const v = verifyCatch({ exif: {}, position: harbour, caughtAt: "2026-07-14T06:45:00" });
    expect(v.level).toBe("unverified");
    expect(verificationReasons(v).join(" ")).not.toMatch(/doesn't match/i);
  });

  it("gives partial credit when only one signal matches", () => {
    const v = verifyCatch({ exif: { takenAt: taken }, position: harbour, caughtAt: "2026-07-14T06:45:00" });
    expect(v.level).toBe("partial");
  });
});
