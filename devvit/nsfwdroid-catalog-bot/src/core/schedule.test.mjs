import { describe, expect, it } from "vitest";
import { resolveTargetSubreddit } from "./schedule.mjs";

describe("resolveTargetSubreddit", () => {
  it("prefers explicit setting over install subreddit", () => {
    expect(resolveTargetSubreddit("OtherSub", "NSFWDroidHub")).toBe("OtherSub");
  });

  it("falls back to install subreddit when setting is empty", () => {
    expect(resolveTargetSubreddit("", "NSFWDroidHub")).toBe("NSFWDroidHub");
    expect(resolveTargetSubreddit(undefined, "r/NSFWDroidHub")).toBe("NSFWDroidHub");
  });

  it("strips r/ prefix from setting", () => {
    expect(resolveTargetSubreddit("r/NSFWDroidHub", "")).toBe("NSFWDroidHub");
  });
});