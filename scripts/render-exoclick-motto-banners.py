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
STOREFRONT_TAGLINE = (
    "Over hundreds of 18+ web & mobile games - itch.io | steam | nutaku"
)


def motto_caps(compact: bool = False) -> str:
    return (MOTTO_COMPACT if compact else MOTTO).upper()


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


def wrap_caps_lines(
    draw: ImageDraw.ImageDraw,
    text: str,
    max_width: int,
    size: int,
    bold: bool = True,
) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    f = font(size, bold=bold)
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=f) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [text]


def draw_motto_band(
    im: Image.Image,
    band_top: int,
    band_bottom: int,
    *,
    compact: bool = False,
) -> None:
    """Bottom strip (leaderboard sizes only)."""
    draw = ImageDraw.Draw(im)
    pad_x = max(8, im.width // 40)
    pad_y = max(2, (band_bottom - band_top) // 18)
    inner_w = im.width - 2 * pad_x
    inner_h = band_bottom - band_top - 2 * pad_y
    text = motto_caps(compact)

    chosen_size = 10
    chosen_lines: list[str] = [text]
    chosen_font = font(10, bold=True)
    for size in range(min(96, inner_h), 7, -1):
        f = font(size, bold=True)
        lines = wrap_caps_lines(draw, text, inner_w, size, bold=True)
        line_gap = max(2, size // 12)
        block_h = len(lines) * (f.size + line_gap) - line_gap
        widest = max(draw.textlength(line, font=f) for line in lines)
        if block_h <= inner_h and widest <= inner_w:
            chosen_size = size
            chosen_lines = lines
            chosen_font = f
            break

    line_gap = max(2, chosen_size // 12)
    block_h = len(chosen_lines) * (chosen_font.size + line_gap) - line_gap
    y = band_top + pad_y + (inner_h - block_h) // 2
    for line in chosen_lines:
        lw = draw.textlength(line, font=chosen_font)
        draw.text(((im.width - lw) / 2, y), line, font=chosen_font, fill=WHITE)
        y += chosen_font.size + line_gap


def _text_x_centered(
    draw: ImageDraw.ImageDraw,
    col_x: int,
    col_w: int,
    line: str,
    f: ImageFont.FreeTypeFont,
) -> float:
    return col_x + (col_w - draw.textlength(line, font=f)) / 2


def draw_left_motto_column(
    draw: ImageDraw.ImageDraw,
    *,
    x: int,
    y_top: int,
    y_bottom: int,
    max_width: int,
    compact: bool,
    show_tagline: bool,
) -> None:
    """URL, centered white ALL CAPS motto, centered storefront tagline — left of Vesper."""
    pad_y = max(4, max_width // 30)
    gap_after_site = max(2, min(10, pad_y // 2))

    title_f = fit_text(draw, SITE, max_width, min(64, max(14, max_width // 6)), bold=True)

    tag_block_h = 0
    tag_lines: list[str] = []
    tag_font = font(10, bold=False)
    if show_tagline:
        tag_target = max(13, min(36, max_width // 7))
        tag_font = fit_text(draw, STOREFRONT_TAGLINE, max_width, tag_target, bold=False)
        tag_lines = wrap_caps_lines(
            draw,
            STOREFRONT_TAGLINE,
            max_width,
            tag_font.size,
            bold=False,
        )
        line_gap = max(2, tag_font.size // 4)
        tag_block_h = len(tag_lines) * (tag_font.size + line_gap) - line_gap + pad_y

    motto_h = max(
        0,
        (y_bottom - y_top) - title_f.size - gap_after_site - tag_block_h,
    )
    text = motto_caps(compact)

    chosen_font = font(10, bold=True)
    chosen_lines = [text]
    chosen_size = 10
    motto_cap = min(int(motto_h * 0.92), 84 if not compact else 56)
    for size in range(max(8, motto_cap), 7, -1):
        f = font(size, bold=True)
        lines = wrap_caps_lines(draw, text, max_width, size, bold=True)
        line_gap = max(2, size // 10)
        block_h = len(lines) * (f.size + line_gap) - line_gap
        widest = max(draw.textlength(line, font=f) for line in lines)
        if block_h <= motto_h and widest <= max_width:
            chosen_font = f
            chosen_lines = lines
            chosen_size = size
            break

    line_gap = max(2, chosen_size // 10)
    motto_block_h = len(chosen_lines) * (chosen_font.size + line_gap) - line_gap

    total_h = title_f.size + gap_after_site + motto_block_h + tag_block_h
    y = y_top + max(0, (y_bottom - y_top - total_h) // 2)

    draw.text(
        (_text_x_centered(draw, x, max_width, SITE, title_f), y),
        SITE,
        font=title_f,
        fill=WHITE,
    )
    motto_slack = max(0, motto_h - motto_block_h)
    motto_nudge = min(motto_slack, max(6, int(motto_slack * 0.22)))
    my = y + title_f.size + gap_after_site + motto_nudge
    for line in chosen_lines:
        draw.text(
            (_text_x_centered(draw, x, max_width, line, chosen_font), my),
            line,
            font=chosen_font,
            fill=WHITE,
        )
        my += chosen_font.size + line_gap

    if show_tagline and tag_lines:
        ty = y_bottom - tag_block_h + pad_y // 2
        tg = max(2, tag_font.size // 4)
        for line in tag_lines:
            draw.text(
                (_text_x_centered(draw, x, max_width, line, tag_font), ty),
                line,
                font=tag_font,
                fill=ACCENT,
            )
            ty += tag_font.size + tg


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

    band_h = max(int(h * 0.42), 24 if h > 60 else 18)
    content_bottom = h - band_h - 1
    draw.line((0, content_bottom, w, content_bottom), fill=ACCENT, width=2)
    draw.rectangle((0, content_bottom + 1, w, h), fill=BG)

    pad = max(6, w // 50)
    site_f = fit_text(draw, SITE, w - 2 * pad, max(10, h // 7), bold=True)
    draw.text((pad, pad), SITE, font=site_f, fill=WHITE)

    bust_max_h = max(8, content_bottom - pad)
    bust_w = min(int(bust_max_h * 0.85), w - 2 * pad)
    if bust_path.is_file() and bust_max_h > 12:
        bust = Image.open(bust_path).convert("RGB")
        bust = bust.resize((bust_w, int(bust_w * 4 / 3)), Image.Resampling.LANCZOS)
        crop_h = min(bust.height, bust_max_h)
        crop = bust.crop((0, 0, bust_w, crop_h))
        x = (w - bust_w) // 2
        y = max(pad, content_bottom - crop_h)
        im.paste(crop, (x, y))

    draw_motto_band(im, content_bottom + 1, h, compact=w <= 400)

    return im


def draw_vesper_native(w: int, h: int, bust_path: Path) -> Image.Image:
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    bar = max(4, w // 150)
    draw.rectangle((0, 0, bar, h), fill=ACCENT)

    pad = max(8, min(w, h) // 28)
    text_x = bar + pad

    target_h = h - 2 * pad
    target_w = int(target_h * 3 / 4)
    max_vesper_w = max(int(w * 0.46), int(w * 0.34))
    if target_w > max_vesper_w:
        target_w = max_vesper_w
        target_h = int(target_w * 4 / 3)

    vesper_x = w - pad - target_w
    left_max_w = max(24, vesper_x - text_x - pad)

    if bust_path.is_file():
        bust = Image.open(bust_path).convert("RGB")
        bust = bust.resize((target_w, target_h), Image.Resampling.LANCZOS)
        vesper_y = pad + max(0, (h - 2 * pad - target_h) // 2)
        im.paste(bust, (vesper_x, vesper_y))

    show_tagline = w >= 280 and h >= 120
    draw_left_motto_column(
        draw,
        x=text_x,
        y_top=pad,
        y_bottom=h - pad,
        max_width=left_max_w,
        compact=w < 520,
        show_tagline=show_tagline,
    )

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
        ("nsfwdroid-vesper-mature-1200x628.png", draw_vesper_native(1200, 628, BUST_MATURE)),
    ]


def render_spicy_set() -> list[tuple[str, Image.Image]]:
    if not BUST_SPICY.is_file():
        raise SystemExit(f"missing spicy source art: {BUST_SPICY}")
    return [
        (
            "nsfwdroid-spicy-728x90.png",
            draw_vesper_leaderboard(728, 90, BUST_SPICY),
        ),
        ("nsfwdroid-spicy-300x250.png", draw_vesper_native(300, 250, BUST_SPICY)),
        ("nsfwdroid-spicy-1200x628.png", draw_vesper_native(1200, 628, BUST_SPICY)),
        ("nsfwdroid-spicy-160x600.png", draw_vesper_native(160, 600, BUST_SPICY)),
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