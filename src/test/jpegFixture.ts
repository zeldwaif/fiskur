/**
 * Builds a tiny but structurally real JPEG carrying an EXIF block, so the hand-written
 * parser is tested against actual bytes rather than mocks. Layout (offsets from the TIFF
 * header): header · IFD0 (Exif + GPS pointers) · Exif IFD (DateTimeOriginal) · GPS IFD ·
 * value area (date string, latitude and longitude rationals).
 */
export interface FixtureOptions {
  littleEndian?: boolean;
  lat?: [number, number, number];
  latRef?: "N" | "S";
  lng?: [number, number, number];
  lngRef?: "E" | "W";
  takenAt?: string; // "YYYY:MM:DD HH:MM:SS"
}

export function buildExifJpeg({
  littleEndian = true,
  lat = [43, 38, 6],
  latRef = "N",
  lng = [79, 22, 30],
  lngRef = "W",
  takenAt = "2026:07:14 06:32:10",
}: FixtureOptions = {}): Uint8Array {
  const le = littleEndian;
  const tiff = new DataView(new ArrayBuffer(178));
  const u16 = (o: number, v: number) => tiff.setUint16(o, v, le);
  const u32 = (o: number, v: number) => tiff.setUint32(o, v, le);
  const entry = (o: number, tag: number, type: number, count: number, value: number) => {
    u16(o, tag); u16(o + 2, type); u32(o + 4, count); u32(o + 8, value);
  };
  const ascii = (o: number, s: string) => [...s].forEach((ch, i) => tiff.setUint8(o + i, ch.charCodeAt(0)));

  tiff.setUint16(0, le ? 0x4949 : 0x4d4d); // byte-order mark is endian-independent
  u16(2, 42);
  u32(4, 8);

  // IFD0 at 8: two pointers.
  u16(8, 2);
  entry(10, 0x8769, 4, 1, 38); // Exif IFD
  entry(22, 0x8825, 4, 1, 56); // GPS IFD

  // Exif IFD at 38: DateTimeOriginal, 20 ASCII bytes at 110.
  u16(38, 1);
  entry(40, 0x9003, 2, 20, 110);

  // GPS IFD at 56. Refs are 2 bytes ("N\0"), so they sit inline in the entry.
  u16(56, 4);
  entry(58, 0x0001, 2, 2, 0);
  ascii(66, latRef);
  entry(70, 0x0002, 5, 3, 130);
  entry(82, 0x0003, 2, 2, 0);
  ascii(90, lngRef);
  entry(94, 0x0004, 5, 3, 154);

  ascii(110, takenAt);
  const rationals = (o: number, parts: number[]) =>
    parts.forEach((p, i) => { u32(o + i * 8, Math.round(p * 100)); u32(o + i * 8 + 4, 100); });
  rationals(130, lat);
  rationals(154, lng);

  const exifHeader = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
  const app1Size = 2 + exifHeader.length + tiff.byteLength;
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1, app1Size >> 8, app1Size & 0xff,
    ...exifHeader,
    ...new Uint8Array(tiff.buffer),
    0xff, 0xda, 0x00, 0x02,
    0xff, 0xd9,
  ]);
}

export const asFile = (bytes: Uint8Array, name = "catch.jpg", type = "image/jpeg") =>
  new File([new Uint8Array(bytes).buffer as ArrayBuffer], name, { type });
