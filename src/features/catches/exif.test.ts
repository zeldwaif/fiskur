// @vitest-environment node
// Node has a spec-complete File/Blob; jsdom's File has no arrayBuffer().
import { describe, it, expect } from "vitest";
import { readExif } from "./exif";
import { buildExifJpeg, asFile } from "@/test/jpegFixture";

describe("readExif", () => {
  it.each([true, false])("reads GPS and capture time (little-endian: %s)", async (littleEndian) => {
    const exif = await readExif(asFile(buildExifJpeg({ littleEndian })));
    expect(exif.lat).toBeCloseTo(43 + 38 / 60 + 6 / 3600, 6);
    expect(exif.lng).toBeCloseTo(-(79 + 22 / 60 + 30 / 3600), 6); // W is negative
    expect(exif.takenAt).toEqual(new Date(2026, 6, 14, 6, 32, 10));
  });

  it("makes southern latitudes negative", async () => {
    const exif = await readExif(asFile(buildExifJpeg({ latRef: "S", lngRef: "E" })));
    expect(exif.lat).toBeLessThan(0);
    expect(exif.lng).toBeGreaterThan(0);
  });

  it("returns nothing for a file that isn't a JPEG", async () => {
    expect(await readExif(asFile(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), "a.png", "image/png"))).toEqual({});
  });

  it("degrades quietly on a truncated file instead of throwing", async () => {
    const bytes = buildExifJpeg().slice(0, 40);
    expect(await readExif(asFile(bytes))).toEqual({});
  });

  it("ignores a malformed capture date but keeps the GPS", async () => {
    const exif = await readExif(asFile(buildExifJpeg({ takenAt: "not a real date!!!!" })));
    expect(exif.takenAt).toBeUndefined();
    expect(exif.lat).toBeDefined();
  });
});
