#!/usr/bin/env python3
"""Strip checkerboard / light backgrounds from owner decor uploads → PNG in public/."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

WORKSPACE = Path(__file__).resolve().parents[1]
ASSET_IN = Path("/home/ubuntu/.cursor/projects/workspace/assets")
OUT = WORKSPACE / "public/themes/christmas/decor"

# id -> source filename under ASSET_IN
SINGLE_EXPORTS: dict[str, str] = {
    "snow-tree": "5b7288e1-dd03-439a-86f6-2b78f979253b.jpg",
    "ornaments-hanging": "1b0b6964-00fb-48a4-ae05-86dd25857ef0.jpg",
    "mistletoe-sprig": "e691b78c-c4be-4982-a862-ffd8e0e77da9.jpg",
}

COLLAGE_GRID_3X3 = ("2bddec4b-584d-44b3-a152-0aeafe308f8e.jpg", [
    "icon-gingerbread",
    "icon-holly",
    "icon-candy-cane",
    "icon-bells",
    "icon-bauble",
    "icon-tree",
    "icon-stocking",
    "icon-gift-tag",
    "icon-snowman",
])

COLLAGE_REALISTIC = "73f6d857-ff06-4fd0-b851-7d28f30e83ef.jpg"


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

    grid_file, grid_names = COLLAGE_GRID_3X3
    grid_path = ASSET_IN / grid_file
    if grid_path.exists():
        grid = strip_bg(Image.open(grid_path))
        w, h = grid.size
        cw, ch = w // 3, h // 3
        for i, label in enumerate(grid_names):
            row, col = divmod(i, 3)
            crop = grid.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
            save_png(crop, OUT / f"{label}.png")

    collage = ASSET_IN / COLLAGE_REALISTIC
    if collage.exists():
        save_png(strip_bg(Image.open(collage)), OUT / "collage-garland-sheet.png")

    print("done →", OUT)


if __name__ == "__main__":
    main()