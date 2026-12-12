import { describe, expect, it } from "vitest";
import { requestPath } from "./request-path.mjs";

describe("requestPath", () => {
  it("keeps path-only URLs", () => {
    expect(requestPath("/internal/scheduler/poll-catalog-feed")).toBe(
      "/internal/scheduler/poll-catalog-feed",
    );
  });

  it("strips query string", () => {
    expect(requestPath("/internal/on-app-upgrade?x=1")).toBe("/internal/on-app-upgrade");
  });

  it("parses absolute webbit URLs", () => {
    expect(
      requestPath("http://webbit.local:4141/internal/scheduler/poll-catalog-feed"),
    ).toBe("/internal/scheduler/poll-catalog-feed");
  });
});