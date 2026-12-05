#!/usr/bin/env python3
"""Render ExoClick banners with current site motto (see src/lib/site.ts)."""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "marketing" / "exoclick"
BUST_MATURE = OUT / "vesper-mature-bust-3x4.jpg"
BUST_SPICY = OUT / "vesper-spicy-bust-3x4.jpg"

BG = (20, 6, 28)
ACCENT = (255, 77, 141)
SUB = (233, 213, 255)
WHITE = (255, 241, 247)
SITE = "nsfwdroid.com"
MOTTO = "#1 Site for NSFW Web & Mobile Gaming"
MOTTO_COMPACT = "#1 NSFW Web & Mobile Gaming"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    )
    for path in candidates:
        if Path(path).is_file():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def fit_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    max_width: int,
    start_size: int,
    bold: bool = False,
) -> ImageFont.FreeTypeFont:
    for size in range(start_size, 8, -1):
        f = font(size, bold=bold)
        if draw.textlength(text, font=f) <= max_width:
            return f
    return font(9, bold=bold)


def wrap_motto(draw: ImageDraw.ImageDraw, max_width: int, size: int) -> list[str]:
    words = MOTTO.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        f = font(size, bold=False)
        if draw.textlength(trial, font=f) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [MOTTO]


def draw_standard_banner(w: int, h: int) -> Image.Image:
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    bar = max(4, w // 80)
    draw.rectangle((0, 0, bar, h), fill=ACCENT)

    pad = max(12, w // 24)
    text_x = pad + bar
    max_w = w - text_x - pad

    title_f = fit_text(draw, SITE, max_w, min(72, h // 4), bold=True)
    draw.text((text_x, h * 0.28), SITE, font=title_f, fill=WHITE)

    motto_size = max(12, min(36, h // 10))
    lines = wrap_motto(draw, max_w, motto_size)
    y = h * 0.28 + title_f.size + max(8, h // 40)
    line_f = font(motto_size, bold=False)
    for line in lines:
        draw.text((text_x, y), line, font=line_f, fill=SUB)
        y += line_f.size + 4

    return im


def draw_vesper_leaderboard(w: int, h: int, bust_path: Path) -> Image.Image:
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    draw.line((0, h - 2, w, h - 2), fill=ACCENT, width=2)

    bust_w = int(h * 0.95)
    if bust_path.is_file():
        bust = Image.open(bust_path).convert("RGB")
        bust = bust.resize((bust_w, int(bust_w * 4 / 3)), Image.Resampling.LANCZOS)
        crop = bust.crop((0, 0, bust_w, min(bust.height, h - 4)))
        x = (w - bust_w) // 2
        im.paste(crop, (x, 0))

    panel_h = max(22, h // 3)
    draw.rectangle((0, h - panel_h - 2, w, h - 2), fill=BG)

    pad = 10
    max_w = w - 2 * pad
    motif = MOTTO_COMPACT if w <= 400 else MOTTO
    motto_f = fit_text(draw, motif, max_w, max(11, h // 7), bold=False)
    mw = draw.textlength(motif, font=motto_f)
    draw.text(((w - mw) / 2, h - panel_h + 2), motif, font=motto_f, fill=SUB)

    site_f = fit_text(draw, SITE, max_w, max(13, h // 6), bold=True)
    sw = draw.textlength(SITE, font=site_f)
    draw.text(((w - sw) / 2, h - panel_h + motto_f.size + 6), SITE, font=site_f, fill=WHITE)

    return im


def draw_vesper_native(w: int, h: int, bust_path: Path, tagline: str | None = None) -> Image.Image:
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    draw.rectangle((0, 0, max(4, w // 150), h), fill=ACCENT)

    left_w = int(w * 0.44)
    pad = max(12, w // 30)
    title_f = fit_text(draw, SITE, left_w - 2 * pad, min(64, h // 8), bold=True)
    draw.text((pad + 8, pad + 8), SITE, font=title_f, fill=WHITE)

    motto_size = max(14, min(32, h // 18))
    lines = wrap_motto(draw, left_w - 2 * pad, motto_size)
    y = pad + 8 + title_f.size + max(6, h // 50)
    lf = font(motto_size, bold=False)
    for line in lines:
        draw.text((pad + 8, y), line, font=lf, fill=SUB)
        y += lf.size + 4
    if tagline:
        draw.text((pad + 8, y + 6), tagline, font=font(max(12, motto_size - 6)), fill=ACCENT)

    if bust_path.is_file():
        bust = Image.open(bust_path).convert("RGB")
        target_h = h - 2 * pad
        target_w = int(target_h * 3 / 4)
        bust = bust.resize((target_w, target_h), Image.Resampling.LANCZOS)
        im.paste(bust, (w - target_w - pad, pad))

    return im


def render_mature_set() -> list[tuple[str, Image.Image]]:
    return [
        ("nsfwdroid-standard-1200x628.png", draw_standard_banner(1200, 628)),
        ("nsfwdroid-standard-300x250.png", draw_standard_banner(300, 250)),
        ("nsfwdroid-300x250.png", draw_standard_banner(300, 250)),
        ("nsfwdroid-728x90.png", draw_vesper_leaderboard(728, 90, BUST_MATURE)),
        ("nsfwdroid-728x90-vesper-mature.png", draw_vesper_leaderboard(728, 90, BUST_MATURE)),
        ("nsfwdroid-320x50.png", draw_vesper_leaderboard(320, 50, BUST_MATURE)),
        ("nsfwdroid-160x600.png", draw_standard_banner(160, 600)),
        ("nsfwdroid-300x600.png", draw_standard_banner(300, 600)),
        (
            "nsfwdroid-vesper-mature-1200x628.png",
            draw_vesper_native(1200, 628, BUST_MATURE, "Curated itch.io & Steam listings"),
        ),
    ]


def render_spicy_set() -> list[tuple[str, Image.Image]]:
    if not BUST_SPICY.is_file():
        raise SystemExit(f"missing spicy source art: {BUST_SPICY}")
    return [
        (
            "nsfwdroid-spicy-728x90.png",
            draw_vesper_leaderboard(728, 90, BUST_SPICY),
        ),
        (
            "nsfwdroid-spicy-300x250.png",
            draw_vesper_native(300, 250, BUST_SPICY, None),
        ),
        (
            "nsfwdroid-spicy-1200x628.png",
            draw_vesper_native(
                1200,
                628,
                BUST_SPICY,
                "18+ web & mobile games — itch.io & Steam",
            ),
        ),
        (
            "nsfwdroid-spicy-160x600.png",
            draw_vesper_native(160, 600, BUST_SPICY, None),
        ),
    ]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--set",
        choices=("all", "mature", "spicy"),
        default="all",
        help="Which banner group to render (default: all)",
    )
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    jobs: list[tuple[str, Image.Image]] = []
    if args.set in ("all", "mature"):
        jobs.extend(render_mature_set())
    if args.set in ("all", "spicy"):
        jobs.extend(render_spicy_set())

    for name, image in jobs:
        path = OUT / name
        image.save(path, optimize=True)
        print("wrote", path, image.size)


if __name__ == "__main__":
    main()