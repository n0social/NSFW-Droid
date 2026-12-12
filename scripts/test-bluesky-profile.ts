import assert from "node:assert/strict";
import {
  DEFAULT_DISPLAY_NAME,
  DEFAULT_NOTE,
  DEFAULT_WEBSITE,
} from "./mastodon-update-profile";
import { graphemeLength } from "@/lib/social/compose";

const BLUESKY_DESCRIPTION_MAX_GRAPHEMES = 256;

assert.equal(DEFAULT_DISPLAY_NAME, "NSFW Droid");
assert.equal(DEFAULT_WEBSITE, "https://www.nsfwdroid.com");
assert.ok(DEFAULT_NOTE.length <= 500, `mastodon note ${DEFAULT_NOTE.length} > 500`);
assert.ok(
  graphemeLength(DEFAULT_NOTE) <= BLUESKY_DESCRIPTION_MAX_GRAPHEMES,
  `bluesky description ${graphemeLength(DEFAULT_NOTE)} > ${BLUESKY_DESCRIPTION_MAX_GRAPHEMES}`,
);
assert.ok(DEFAULT_NOTE.includes("Top NSFW mobile & web games listing"));
assert.ok(DEFAULT_NOTE.includes(DEFAULT_WEBSITE));

console.log(
  JSON.stringify({
    ok: true,
    note_len: DEFAULT_NOTE.length,
    description_graphemes: graphemeLength(DEFAULT_NOTE),
  }),
);