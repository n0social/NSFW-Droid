import { describe, expect, it } from "vitest";
import { chooseEntriesToPost, normalizeEntries } from "../core/bot-core.mjs";
import { requestPath } from "../core/request-path.mjs";

describe("handlers routing paths", () => {
  it("matches scheduler endpoint from absolute webbit URL", () => {
    expect(
      requestPath("http://webbit.local:8080/internal/scheduler/poll-catalog-feed"),
    ).toBe("/internal/scheduler/poll-catalog-feed");
  });
});

describe("chooseEntriesToPost first-run simulation", () => {
  it("selects newest feed rows when checkpoint is empty", async () => {
    const res = await fetch("https://www.nsfwdroid.com/api/feeds/reddit-catalog?limit=50");
    const json = await res.json();
    expect(res.ok).toBe(true);
    const entries = normalizeEntries(json.items);
    expect(entries.length).toBeGreaterThan(0);
    const selected = chooseEntriesToPost({
      entries,
      checkpoint: null,
      dedupe: [],
      maxPostsPerRun: 2,
    });
    expect(selected.length).toBe(2);
  });
});