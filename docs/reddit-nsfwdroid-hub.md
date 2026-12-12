# r/NSFWDroidHub — community copy & rules

**Subreddit:** [r/NSFWDroidHub](https://www.reddit.com/r/NSFWDroidHub/)  
**Catalog:** [https://www.nsfwdroid.com](https://www.nsfwdroid.com)  
**Fediverse:** [https://mastodon.social/@nsfwdroid](https://mastodon.social/@nsfwdroid)

Use this doc when editing the sub in **Mod Tools → Community settings / Rules**. Copy each block into Reddit’s fields. A future `reddit-bootstrap-subreddit` script can read the same text.

---

## Display title (community name)

```text
NSFW Droid Hub — Web & Mobile Adult Games
```

---

## Description (short; search & mobile about)

```text
18+ hub for NSFW web, Android & iOS games. Curated by NSFW Droid — new listings, store links (itch, Steam, Nutaku). We list games; we don’t host them. https://www.nsfwdroid.com
```

---

## Sidebar / welcome text (old Reddit / community details)

```text
Welcome to NSFW Droid Hub.

What we are
• Community for NSFW browser, Android & iOS games
• Official catalog: https://www.nsfwdroid.com
• Automated “new game” posts link to catalog pages (store links live on-site)

What belongs here
• Game recommendations, questions, platform help (web / APK / iOS)
• Links to official storefronts: itch.io, Steam, Nutaku, dev sites
• Sharing our /game/ pages when discussing a title

What does not belong
• Anyone under 18 or content involving minors
• Piracy, cracked APKs, stolen builds, password dumps
• Random porn or hentai dumps with no game angle
• Scams, malware links, “free premium” bait

Fediverse: https://mastodon.social/@nsfwdroid
Be excellent to each other. Reddit sitewide rules apply.
```

---

## Community rules (paste into Mod Tools → Rules)

Add rules **in this order**. Reddit wants a **short rule title** plus **description** (why it matters / what to do).

### Rule 1 — Adults only

**Title:** `18+ only — adults and adult games`

**Description:**

```text
This sub is for adults discussing NSFW video games. You must be 18 or older to participate. Zero tolerance for sexual content involving minors, “barely legal” bait, or anyone who appears underage. Violations = immediate ban and report to Reddit.
```

**Report reason label:** `Underage / minors`

---

### Rule 2 — On-topic: NSFW games

**Title:** `NSFW video games only`

**Description:**

```text
Posts must be about NSFW games (web, mobile, PC) — gameplay, releases, recommendations, tech help, or storefront links. Generic porn dumps, solo character art with no game context, and “looking for sauce” with no game tie-in are off-topic and will be removed.
```

**Report reason label:** `Off-topic / not a game`

---

### Rule 3 — Official links; no piracy

**Title:** `Official store links only — no piracy`

**Description:**

```text
Link to official storefronts (itch.io, Steam, Nutaku, Google Play / App Store where applicable) or the game’s developer site. Do not post cracked APKs, repacks, torrents, file lockers, or “DM for link.” NSFW Droid catalog pages (nsfwdroid.com/game/…) are allowed.
```

**Report reason label:** `Piracy / illegal download`

---

### Rule 4 — No malware or scams

**Title:** `No malware, surveys, or scam downloads`

**Description:**

```text
Do not share executables from untrusted hosts, fake “installers,” crypto drains, or sites that require endless surveys. When in doubt, link the official store page.
```

**Report reason label:** `Spam / harmful link`

---

### Rule 5 — Spam and self-promotion

**Title:** `No spam or excessive self-promo`

**Description:**

```text
Do not flood the sub with the same link, use multiple accounts to promote one game, or post low-effort ads with no discussion value. Developers may share their game occasionally if they participate in the community; follow Reddit’s self-promotion guidelines. The NSFW Droid bot posts new catalog entries at a low rate — don’t dupe the same title manually.
```

**Report reason label:** `Spam / self-promotion`

---

### Rule 6 — Be civil

**Title:** `Be civil — no harassment`

**Description:**

```text
No harassment, slurs, hate, threats, or brigading. Debate games and platforms; don’t attack people. NSFW content in posts must stay within Reddit’s sitewide rules.
```

**Report reason label:** `Harassment / rude`

---

### Rule 7 — Titles and flairs

**Title:** `Clear titles and platform tags`

**Description:**

```text
Use descriptive post titles (game name, platform). Use flairs when available (Web, Android, iOS, Steam, itch, Nutaku, Question, Meta). No clickbait or misleading “free game” titles for paid titles.
```

**Report reason label:** `Misleading title`

---

### Rule 8 — Reddit sitewide rules

**Title:** `Follow Reddit’s Content Policy`

**Description:**

```text
All Reddit sitewide rules and the [Content Policy](https://www.redditinc.com/policies/content-policy) apply. Illegal content, non-consensual media, and doxxing are banned and will be reported.
```

**Report reason label:** `Breaks sitewide policy`

---

## Optional flairs (suggested)

| Flair | Use |
| --- | --- |
| `New on catalog` | Bot posts / official new listings |
| `Web` | Browser games |
| `Android` | APK / mobile Android |
| `iOS` | Mobile iOS |
| `Steam` | Steam releases |
| `itch.io` | itch releases |
| `Nutaku` | Nutaku titles |
| `Question` | Help / “what should I play?” |
| `Meta` | Subreddit or site feedback |

---

## After rules are live — bot wiring

1. Bot account is **moderator** on r/NSFWDroidHub.  
2. Droplet: `REDDIT_HOME_SUBREDDIT=NSFWDroidHub` (see [social-reddit.md](social-reddit.md)).  
3. Dry-run, then enable posting — bot does **not** edit these rules unless we add a separate bootstrap script with your approval.