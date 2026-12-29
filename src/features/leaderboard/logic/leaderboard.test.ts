import { describe, it, expect } from "vitest";
import { buildLeaderboard, verifiedCatches } from "./leaderboard";
import type { Angler } from "../types";
import type { CatchLog } from "@/features/catches/types";

let n = 0;
const fish = (over: Partial<CatchLog>): CatchLog => ({
  id: `c${n++}`, speciesId: "bass", speciesName: "Bass", caughtAt: "2026-07-01T07:00:00",
  released: true, createdAt: "2026-07-01T07:00:00",
  verification: { level: "verified", location: "match", time: "match", photoHasLocation: true, photoHasTime: true },
  ...over,
});
const angler = (id: string, catches: CatchLog[]): Angler => ({ id, displayName: id, handle: id, catches, isSample: false, isSelf: false });

describe("leaderboard", () => {
  it("counts only verified catches", () => {
    const unverified = fish({ verification: undefined });
    expect(verifiedCatches([fish({}), unverified])).toHaveLength(1);
  });

  it("ranks by species diversity, not volume", () => {
    const many = angler("many", Array.from({ length: 6 }, () => fish({})));
    const diverse = angler("diverse", ["pike", "perch", "carp"].map((s) => fish({ speciesId: s })));
    const board = buildLeaderboard("diversity", [many, diverse]);
    expect(board[0].angler.id).toBe("diverse");
  });

  it("keeps non-qualifying anglers visible with a reason", () => {
    const none = angler("none", [fish({ verification: undefined })]);
    const board = buildLeaderboard("diversity", [none]);
    expect(board[0].qualified).toBe(false);
    expect(board[0].note).toMatch(/unverified/);
  });
});
