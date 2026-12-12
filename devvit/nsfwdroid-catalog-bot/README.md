# NSFW Droid catalog bot (Devvit)

Polls `https://www.nsfwdroid.com/api/feeds/reddit-catalog` and posts new game **link** submissions to **r/NSFWDroidHub**, with a bot comment mirroring Mastodon catalog copy plus site motto and catalog CTA.

Operator setup: [docs/devvit-reddit-catalog.md](../../docs/devvit-reddit-catalog.md)

```bash
npm install
npm run build
npx devvit login
npx devvit upload
```