import assert from "node:assert/strict";
import { clampRedditCatalogFeedLimit } from "../src/lib/reddit-catalog-feed";

assert.equal(clampRedditCatalogFeedLimit(null), 40);
assert.equal(clampRedditCatalogFeedLimit("5"), 5);
assert.equal(clampRedditCatalogFeedLimit("999"), 100);
assert.equal(clampRedditCatalogFeedLimit("nope"), 40);

console.log("test-reddit-catalog-feed: ok");