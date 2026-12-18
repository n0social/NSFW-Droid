# Phone collage tiles (ExoClick)

Optional per-game panels for the **phone collage** native layout (`--set collage`).

1. Add JPEG/PNG files here (listing cover crops you own rights to use in ads).
2. List filenames in `manifest.json` (order = left-to-right on landscape phone, top-to-bottom on skyscraper).

```json
{
  "tiles": ["game-a.jpg", "game-b.jpg", "game-c.jpg"]
}
```

If `manifest.json` is missing or empty, the renderer uses `../collage-strip-16x9.jpg` (three-panel strip).

Sync from production cover URLs (edit URLs first):

```bash
python3 scripts/sync-exoclick-collage-tiles.py
```