#!/usr/bin/env python3
"""Clean uploaded wreath frame: transparent center + remove inner red speckles."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

SRC = Path(
    "/home/ubuntu/.cursor/projects/workspace/assets/b3e88902-8e9a-43fd-b19f-e8931e2555a8.jpg"
)
OUT = Path(__file__).resolve().parents[1] / "public/themes/christmas/card-frame.png"


def is_checker(px: tuple[int, ...]) -> bool:
    r, g, b = px[:3]
    # Light gray / off-white checkerboard in the export
    if r > 200 and g > 200 and b > 200:
        return True
    if 180 <= r <= 210 and 180 <= g <= 210 and 180 <= b <= 210:
        return True
    return False


def is_inner_red_speck(r: int, g: int, b: int) -> bool:
    return r > 160 and g < 100 and b < 100 and r > g + 40 and r > b + 40


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    w, h = im.size
    px = im.load()
    cx, cy = w // 2, h // 2

    # Pass 1: transparent checkerboard center
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if is_checker(p):
                px[x, y] = (p[0], p[1], p[2], 0)

    # Pass 2: clear inner window (red berry specks + white JPEG fringe dots)
    margin_x, margin_y = int(w * 0.20), int(h * 0.20)
    for y in range(margin_y, h - margin_y):
        for x in range(margin_x, w - margin_x):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            light_fringe = r > 175 and g > 175 and b > 175
            red_speck = is_inner_red_speck(r, g, b)
            if not light_fringe and not red_speck:
                continue
            if red_speck:
                neighbors_red = 0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            nr, ng, nb, na = px[nx, ny]
                            if na and is_inner_red_speck(nr, ng, nb):
                                neighbors_red += 1
                if neighbors_red > 4:
                    continue
            px[x, y] = (0, 0, 0, 0)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    im.save(OUT, optimize=True)
    print(f"Wrote {OUT} ({w}x{h})")


if __name__ == "__main__":
    main()