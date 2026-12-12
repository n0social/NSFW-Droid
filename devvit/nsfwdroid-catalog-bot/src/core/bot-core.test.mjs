import { describe, expect, it } from "vitest";
import { chooseEntriesToPost, normalizeEntries } from "./bot-core.mjs";

describe("chooseEntriesToPost", () => {
  const entries = normalizeEntries([
    { id: "a", title: "Game A", url: "https://www.nsfwdroid.com/game/a", firstSeenAt: "2026-01-01T00:00:00.000Z" },
    { id: "b", title: "Game B", url: "https://www.nsfwdroid.com/game/b", firstSeenAt: "2026-01-02T00:00:00.000Z" },
    { id: "c", title: "Game C", url: "https://www.nsfwdroid.com/game/c", firstSeenAt: "2026-01-03T00:00:00.000Z" },
    { id: "d", title: "Game D", url: "https://www.nsfwdroid.com/game/d", firstSeenAt: "2026-01-04T00:00:00.000Z" },
  ]);

  it("first run posts only the newest entries up to maxPostsPerRun", () => {
    const selected = chooseEntriesToPost({
      entries,
      checkpoint: null,
      dedupe: [],
      maxPostsPerRun: 2,
    });
    expect(selected.map((item) => item.fingerprint)).toEqual(["c", "d"]);
  });
});