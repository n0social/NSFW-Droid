#!/usr/bin/env python3
"""Download collage tile JPEGs from manifest URLs (for ExoClick phone banners)."""
from __future__ import annotations

import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TILES = ROOT / "assets" / "marketing" / "exoclick" / "collage-tiles"
MANIFEST = TILES / "manifest.json"


def safe_name(url: str, index: int) -> str:
    base = re.sub(r"[^a-zA-Z0-9._-]+", "-", url.rsplit("/", 1)[-1])[:80]
    if not base.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        base = f"tile-{index}.jpg"
    return base


def main() -> None:
    if not MANIFEST.is_file():
        print(f"missing {MANIFEST}", file=sys.stderr)
        sys.exit(1)
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    urls = data.get("urls") or []
    if not urls:
        print("manifest has no urls — add cover URLs under urls: []", file=sys.stderr)
        sys.exit(1)
    TILES.mkdir(parents=True, exist_ok=True)
    names: list[str] = []
    for i, url in enumerate(urls):
        name = safe_name(url, i)
        dest = TILES / name
        print("fetch", url, "->", dest.name)
        urllib.request.urlretrieve(url, dest)
        names.append(name)
    data["tiles"] = names
    data.pop("urls", None)
    MANIFEST.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print("updated manifest with", len(names), "tile(s)")


if __name__ == "__main__":
    main()