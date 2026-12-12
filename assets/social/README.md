# Social profile art

| Asset | Path |
| --- | --- |
| Mastodon + Bluesky header (1500×500) | `public/social/mastodon-banner-vesper-bunny-motto.png` |
| Full banner source (character + background) | `mastodon-banner-vesper-bunny-motto-source.jpg` |
| Editable typography mockup | `mastodon-banner-vesper-bunny-motto.svg` |

Motto text must match `siteTagline` in `src/lib/site.ts`.

Regenerate PNG after editing the JPG source:

```bash
npx tsx scripts/generate-social-profile-banner.ts
```

Avatar (`mastodon-avatar-vesper.png`, ~400×400) is not committed; keep a copy on the droplet or in your vault.