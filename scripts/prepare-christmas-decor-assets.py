#!/usr/bin/env python3
"""Owner Christmas decor → transparent PNGs (snow tree, ornaments, snow floor tile)."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

WORKSPACE = Path(__file__).resolve().parents[1]
ASSET_IN = Path("/home/ubuntu/.cursor/projects/workspace/assets")
OUT = WORKSPACE / "public/themes/christmas/decor"

SINGLE_EXPORTS: dict[str, str] = {
    "snow-tree": "5b7288e1-dd03-439a-86f6-2b78f979253b.jpg",
    "ornaments-hanging": "1b0b6964-00fb-48a4-ae05-86dd25857ef0.jpg",
}


def is_bg(r: int, g: int, b: int) -> bool:
    if r > 198 and g > 198 and b > 198:
        return True
    if abs(r - g) < 12 and abs(g - b) < 12 and 175 <= r <= 215:
        return True
    return False


def strip_bg(im: Image.Image) -> Image.Image:
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_bg(r, g, b):
                px[x, y] = (r, g, b, 0)
    return im


def save_png(im: Image.Image, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, optimize=True)
    print("wrote", dest, im.size)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    for name, fname in SINGLE_EXPORTS.items():
        path = ASSET_IN / fname
        if not path.exists():
            print("skip missing", path)
            continue
        save_png(strip_bg(Image.open(path)), OUT / f"{name}.png")

    snow_tree_path = OUT / "snow-tree.png"
    if snow_tree_path.exists():
        tree = Image.open(snow_tree_path)
        w, h = tree.size
        y0 = int(h * 0.82)
        floor = tree.crop((0, y0, w, h))
        floor = floor.resize((max(w, 512), max(64, floor.height * 3)), Image.Resampling.LANCZOS)
        save_png(floor, OUT / "snow-floor.png")

    print("done →", OUT)


if __name__ == "__main__":
    main()