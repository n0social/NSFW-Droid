#!/usr/bin/env python3
"""Render ExoClick banners with current site motto (see src/lib/site.ts)."""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "marketing" / "exoclick"
BUST_MATURE = OUT / "vesper-mature-bust-3x4.jpg"
BUST_SPICY = OUT / "vesper-spicy-bust-3x4.jpg"
COLLAGE_STRIP = OUT / "collage-strip-16x9.jpg"
COLLAGE_TILES_DIR = OUT / "collage-tiles"
COLLAGE_MANIFEST = COLLAGE_TILES_DIR / "manifest.json"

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
# ExoClick Native: each side <= 900px, 16:9 | 4:3 | 1:1, <= 150 KB JPEG (match UI to file).
EXOCLICK_NATIVE_16X9 = (900, 506)
EXOCLICK_NATIVE_4X3 = (900, 675)
EXOCLICK_NATIVE_1X1 = (900, 900)
EXOCLICK_NATIVE_JPEG_QUALITY = 85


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


def _load_collage_screen(*, tall: bool) -> Image.Image | None:
    """Prefer per-tile images from manifest; fall back to bundled strip."""
    tiles: list[Image.Image] = []
    if COLLAGE_MANIFEST.is_file():
        import json

        data = json.loads(COLLAGE_MANIFEST.read_text(encoding="utf-8"))
        names = data.get("tiles") or []
        for name in names:
            path = COLLAGE_TILES_DIR / str(name)
            if path.is_file():
                tiles.append(Image.open(path).convert("RGB"))
    if not tiles:
        if not COLLAGE_STRIP.is_file():
            return None
        strip = Image.open(COLLAGE_STRIP).convert("RGB")
        panels = 3
        pw = strip.width // panels
        tiles = [
            strip.crop((i * pw, 0, (i + 1) * pw if i < panels - 1 else strip.width, strip.height))
            for i in range(panels)
        ]
    if tall:
        stack = Image.new("RGB", (tiles[0].width, sum(t.height for t in tiles)), BG)
        y = 0
        for t in tiles:
            stack.paste(t, (0, y))
            y += t.height
        return stack
    if len(tiles) == 1:
        return tiles[0]
    gap = max(2, tiles[0].width // 80)
    out_w = sum(t.width for t in tiles) + gap * (len(tiles) - 1)
    out_h = max(t.height for t in tiles)
    row = Image.new("RGB", (out_w, out_h), (12, 4, 18))
    x = 0
    for i, t in enumerate(tiles):
        row.paste(t, (x, (out_h - t.height) // 2))
        x += t.width + (gap if i < len(tiles) - 1 else 0)
    return row


def _paste_screen_in_phone(
    im: Image.Image,
    draw: ImageDraw.ImageDraw,
    *,
    phone_x: int,
    phone_y: int,
    phone_w: int,
    phone_h: int,
    screen: Image.Image,
) -> None:
    radius = max(8, phone_w // 24)
    bezel = max(3, phone_w // 50)
    body = (24, 8, 32)
    draw.rounded_rectangle(
        (phone_x, phone_y, phone_x + phone_w, phone_y + phone_h),
        radius=radius,
        fill=body,
        outline=ACCENT,
        width=max(1, phone_w // 200),
    )
    sx0 = phone_x + bezel
    sy0 = phone_y + bezel
    sx1 = phone_x + phone_w - bezel
    sy1 = phone_y + phone_h - bezel
    sw, sh = sx1 - sx0, sy1 - sy0
    fitted = screen.copy()
    fitted.thumbnail((sw, sh), Image.Resampling.LANCZOS)
    px = sx0 + (sw - fitted.width) // 2
    py = sy0 + (sh - fitted.height) // 2
    im.paste(fitted, (px, py))
    notch_w = max(12, phone_w // 5)
    notch_h = max(3, phone_h // 28)
    nx0 = phone_x + (phone_w - notch_w) // 2
    draw.rounded_rectangle(
        (nx0, phone_y + bezel // 2, nx0 + notch_w, phone_y + bezel // 2 + notch_h),
        radius=notch_h // 2,
        fill=(8, 2, 12),
    )


def draw_phone_collage_native(w: int, h: int, *, soften: str = "none") -> Image.Image:
    """Left motto column + landscape phone with NSFW game-art collage on the right."""
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    bar = max(4, w // 150)
    draw.rectangle((0, 0, bar, h), fill=ACCENT)

    pad = max(8, min(w, h) // 28)
    text_x = bar + pad

    tall = h > w
    phone_h = h - 2 * pad
    if tall:
        phone_w = int(phone_h * 0.52)
    else:
        phone_w = int(phone_h * 2.05)
    max_phone_w = max(int(w * 0.5), int(w * 0.38))
    if phone_w > max_phone_w:
        phone_w = max_phone_w
        phone_h = int(phone_w / (0.52 if tall else 2.05))

    phone_x = w - pad - phone_w
    left_max_w = max(24, phone_x - text_x - pad)
    phone_y = pad + max(0, (h - 2 * pad - phone_h) // 2)

    screen = _load_collage_screen(tall=tall)
    if screen is not None:
        if soften == "soft":
            screen = screen.filter(ImageFilter.GaussianBlur(radius=2))
        elif soften == "pixelate":
            small = screen.resize(
                (max(1, screen.width // 10), max(1, screen.height // 10)),
                Image.Resampling.BILINEAR,
            )
            screen = small.resize(screen.size, Image.Resampling.NEAREST)
        _paste_screen_in_phone(
            im,
            draw,
            phone_x=phone_x,
            phone_y=phone_y,
            phone_w=phone_w,
            phone_h=phone_h,
            screen=screen,
        )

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


def draw_phone_collage_square(w: int, h: int, *, soften: str = "none") -> Image.Image:
    """Stacked copy + phone for ExoClick 1:1 native (avoids center-crop of widescreen art)."""
    if w != h:
        return draw_phone_collage_native(w, h, soften=soften)
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    bar = max(4, w // 150)
    draw.rectangle((0, 0, bar, h), fill=ACCENT)

    pad = max(10, w // 36)
    text_x = bar + pad
    max_text_w = w - text_x - pad
    phone_top = int(h * 0.44)

    draw_left_motto_column(
        draw,
        x=text_x,
        y_top=pad,
        y_bottom=phone_top - pad // 2,
        max_width=max_text_w,
        compact=True,
        show_tagline=True,
    )

    phone_h = h - phone_top - pad
    phone_w = min(max_text_w, int(phone_h * 2.05))
    phone_x = text_x + (max_text_w - phone_w) // 2
    phone_y = phone_top + max(0, (h - pad - phone_top - phone_h) // 2)

    screen = _load_collage_screen(tall=False)
    if screen is not None:
        if soften == "soft":
            screen = screen.filter(ImageFilter.GaussianBlur(radius=2))
        elif soften == "pixelate":
            small = screen.resize(
                (max(1, screen.width // 10), max(1, screen.height // 10)),
                Image.Resampling.BILINEAR,
            )
            screen = small.resize(screen.size, Image.Resampling.NEAREST)
        _paste_screen_in_phone(
            im,
            draw,
            phone_x=phone_x,
            phone_y=phone_y,
            phone_w=phone_w,
            phone_h=phone_h,
            screen=screen,
        )
    return im


def _save_exoclick_native_jpegs(*, soften: str) -> None:
    suffix = "-soft" if soften != "none" else ""
    exports: tuple[tuple[str, tuple[int, int], str], ...] = (
        (f"nsfwdroid-phone-collage-exoclick-native-16x9{suffix}.jpg", EXOCLICK_NATIVE_16X9, "wide"),
        (f"nsfwdroid-phone-collage-exoclick-native-4x3{suffix}.jpg", EXOCLICK_NATIVE_4X3, "wide"),
        (f"nsfwdroid-phone-collage-exoclick-native-1x1{suffix}.jpg", EXOCLICK_NATIVE_1X1, "square"),
    )
    for name, (nw, nh), layout in exports:
        if layout == "square":
            native = draw_phone_collage_square(nw, nh, soften=soften)
        else:
            native = draw_phone_collage_native(nw, nh, soften=soften)
        jpg = OUT / name
        quality = 78 if layout == "square" else EXOCLICK_NATIVE_JPEG_QUALITY
        native.save(jpg, "JPEG", quality=quality, optimize=True)
        kb = jpg.stat().st_size // 1024
        print("wrote", jpg, native.size, f"({kb} KB JPEG)")


def draw_phone_collage_leaderboard(w: int, h: int) -> Image.Image:
    im = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(im)
    band_h = max(int(h * 0.42), 24 if h > 60 else 18)
    content_bottom = h - band_h - 1
    draw.line((0, content_bottom, w, content_bottom), fill=ACCENT, width=2)

    pad = max(6, w // 50)
    site_f = fit_text(draw, SITE, w // 2, max(10, h // 7), bold=True)
    draw.text((pad, pad), SITE, font=site_f, fill=WHITE)

    screen = _load_collage_screen(tall=False)
    if screen is not None and content_bottom > pad + 8:
        strip_h = content_bottom - 2 * pad
        strip_w = min(w // 2, int(strip_h * 2.2))
        ph = strip_h
        pw = int(ph * 2.05)
        if pw > strip_w:
            pw = strip_w
            ph = int(pw / 2.05)
        px = w - pad - pw
        py = pad + (content_bottom - pad - ph) // 2
        _paste_screen_in_phone(
            im,
            draw,
            phone_x=px,
            phone_y=py,
            phone_w=pw,
            phone_h=ph,
            screen=screen,
        )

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


def render_collage_set(*, soften: str = "none") -> list[tuple[str, Image.Image]]:
    if not COLLAGE_STRIP.is_file() and not COLLAGE_MANIFEST.is_file():
        raise SystemExit(
            f"missing collage art: add {COLLAGE_STRIP.name} or {COLLAGE_MANIFEST}"
        )
    suffix = "" if soften == "none" else f"-{soften}"
    return [
        (
            f"nsfwdroid-phone-collage-1200x628{suffix}.png",
            draw_phone_collage_native(1200, 628, soften=soften),
        ),
        (
            f"nsfwdroid-phone-collage-300x250{suffix}.png",
            draw_phone_collage_native(300, 250, soften=soften),
        ),
        (
            f"nsfwdroid-phone-collage-160x600{suffix}.png",
            draw_phone_collage_native(160, 600, soften=soften),
        ),
        (
            f"nsfwdroid-phone-collage-728x90{suffix}.png",
            draw_phone_collage_leaderboard(728, 90),
        ),
        (
            f"nsfwdroid-phone-collage-300x500{suffix}.png",
            draw_phone_collage_square(300, 500, soften=soften),
        ),
        (
            f"nsfwdroid-phone-collage-900x250{suffix}.png",
            draw_phone_collage_native(900, 250, soften=soften),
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
        ("nsfwdroid-spicy-300x250.png", draw_vesper_native(300, 250, BUST_SPICY)),
        ("nsfwdroid-spicy-1200x628.png", draw_vesper_native(1200, 628, BUST_SPICY)),
        ("nsfwdroid-spicy-160x600.png", draw_vesper_native(160, 600, BUST_SPICY)),
    ]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--set",
        choices=("all", "mature", "spicy", "collage", "collage-soft"),
        default="all",
        help="Which banner group to render (default: all)",
    )
    parser.add_argument(
        "--collage-soften",
        choices=("none", "soft", "pixelate"),
        default="none",
        help="Blur or pixelate game collage inside phone (mainstream inventory)",
    )
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    jobs: list[tuple[str, Image.Image]] = []
    if args.set in ("all", "mature"):
        jobs.extend(render_mature_set())
    if args.set in ("all", "spicy"):
        jobs.extend(render_spicy_set())
    soften = args.collage_soften
    if args.set == "collage-soft":
        soften = "soft"
    if args.set in ("all", "collage", "collage-soft"):
        jobs.extend(render_collage_set(soften=soften))

    for name, image in jobs:
        path = OUT / name
        if name.endswith("900x250.png") or name.endswith("900x250-soft.png"):
            image.save(path, optimize=True)
            jpg_path = path.with_suffix(".jpg")
            image.convert("RGB").save(
                jpg_path, "JPEG", quality=80, optimize=True
            )
            print("wrote", path, image.size)
            print("wrote", jpg_path, image.size, f"({jpg_path.stat().st_size // 1024} KB JPEG)")
        else:
            image.save(path, optimize=True)
            print("wrote", path, image.size)

    if args.set in ("all", "collage", "collage-soft"):
        _save_exoclick_native_jpegs(soften=soften)


if __name__ == "__main__":
    main()