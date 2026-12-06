# ExoClick ad creatives

Traffic-buy banners for **https://www.nsfwdroid.com**. Destination URL is set in the ExoClick campaign type, not baked into these images (except `nsfwdroid.com` branding).

**Motto (Dec 2025):** `#1 Site for NSFW Web & Mobile Gaming` — rendered on the standard, phone-collage, and character sets below.

Regenerate after copy changes:

```bash
python3 scripts/render-exoclick-motto-banners.py
```

## How NSFW can the right-side image be?

ExoClick reviews every creative. Rules are **inventory-dependent** (always confirm in [advertiser guidelines](https://www.exoclick.com/) before scaling spend).

| Tier | Right-side visual | Typical inventory | Notes |
| --- | --- | --- | --- |
| **A — Catalog phone (recommended)** | Landscape phone with **game cover collage** (your listings) | Adult + much mainstream | Communicates “mobile NSFW games” without mascot debate. Swap tiles via `collage-tiles/manifest.json`. |
| **A‑soft** | Same, but **blurred** collage (`--set collage-soft`) | Mixed / SEXY-sensitive GEOs | Less punch; fewer publisher blocks. |
| **B — Suggestive character** | Mature Vesper bust (bikini / jacket) | Adult-heavy; **SEXY** label on some mainstream | `nsfwdroid-vesper-mature-1200x628.png`. |
| **C — Explicit character** | Spicy Vesper (ecchi, ahegao, etc.) | **Adult-only** zones you trust | High rejection / label risk on mixed traffic. Keep for tests, not default. |
| **Text only** | No hero image | Safest broad reach | `nsfwdroid-standard-1200x628.png`. |

**Hard lines (all tiers):** landing and site must stay **2257-compliant**; no banned extreme content; no celebrity/deepfake; no misleading “Play” buttons; banners **&lt; 150 KB** PNG; no faster-than-2s rotation. **Mainstream inventory:** no visible nudity (SEXY suggestive may still run with limits). **Adult inventory:** explicit game art on a phone screen is usually easier to justify than explicit mascot art — still must match landing age gate and catalog.

**Practical recommendation:** lead first placement with **phone collage (tier A)** and your approved listing covers; keep Vesper sets for A/B on adult-only segments.

## Phone collage set (default for new campaigns)

Left column = same centered motto layout as Vesper native. Right = **horizontal phone** with game-art strip (bundled `collage-strip-16x9.jpg` or your tiles).

| File | Size | Use |
| --- | --- | --- |
| **`nsfwdroid-phone-collage-exoclick-native-1x1.jpg`** | **900×900** | **Native when UI aspect = 1:1** (most widgets — use this if you saw square crop) |
| `nsfwdroid-phone-collage-exoclick-native-16x9.jpg` | 900×506 | Native when UI aspect = **16:9** |
| `nsfwdroid-phone-collage-exoclick-native-4x3.jpg` | 900×675 | Native when UI aspect = **4:3** |
| `*-soft.jpg` variants | same sizes | Softer collage for mixed traffic |

**Important:** In ExoClick’s upload modal, the **aspect ratio you pick must match the file** (1:1 file + 1:1 selected). A 16:9 image with 1:1 selected center-crops and looks like “half the banner.” Set **anchor point** to left or bottom-left if crops still clip copy.
| `nsfwdroid-phone-collage-1200x628.png` | 1200×628 | Other networks (OG-style); **too large for ExoClick native** |
| `nsfwdroid-phone-collage-300x250.png` | 300×250 | Display banner medium rectangle |
| `nsfwdroid-phone-collage-728x90.png` | 728×90 | Display leaderboard |
| `nsfwdroid-phone-collage-160x600.png` | 160×600 | Display skyscraper |

```bash
python3 scripts/render-exoclick-motto-banners.py --set collage
python3 scripts/render-exoclick-motto-banners.py --set collage-soft
```

Replace strip with real covers:

```bash
# Edit assets/marketing/exoclick/collage-tiles/manifest.json → urls: ["https://...", ...]
python3 scripts/sync-exoclick-collage-tiles.py
python3 scripts/render-exoclick-motto-banners.py --set collage
```

## Spicy Vesper set (more revealing, 18+ campaigns)

Source: `vesper-spicy-bust-3x4.jpg` (after-gate ecchi tier — same Vesper identity, more revealing outfit than mature storefront bust; gaming headphones + phone gameplay). Vesper **native** layouts: URL + **white ALL CAPS motto** fill the **left** of the character; pink tagline: *Over hundreds of 18+ web & mobile games - itch.io | steam | nutaku* (set in `scripts/render-exoclick-motto-banners.py`).

| File | Size |
| --- | --- |
| `nsfwdroid-spicy-1200x628.png` | 1200×628 native |
| `nsfwdroid-spicy-728x90.png` | 728×90 leaderboard |
| `nsfwdroid-spicy-300x250.png` | 300×250 |
| `nsfwdroid-spicy-160x600.png` | 160×600 |

```bash
python3 scripts/render-exoclick-motto-banners.py --set spicy
```

Use only on **18+** traffic sources that allow suggestive character creative.

## Ready to upload (motto, SFW-mature Vesper)

| File | Size | Use |
| --- | --- | --- |
| `nsfwdroid-standard-1200x628.png` | 1200×628 | Native / social-style |
| `nsfwdroid-vesper-mature-1200x628.png` | 1200×628 | Native with mature Vesper bust |
| `nsfwdroid-standard-300x250.png` / `nsfwdroid-300x250.png` | 300×250 | Medium rectangle |
| `nsfwdroid-728x90-vesper-mature.png` / `nsfwdroid-728x90.png` | 728×90 | Leaderboard / footer-style |
| `nsfwdroid-320x50.png` | 320×50 | Mobile banner |
| `nsfwdroid-160x600.png` | 160×600 | Wide skyscraper |
| `nsfwdroid-300x600.png` | 300×600 | Half page |

## Legacy concepts (pre-motto art)

Older generator drafts — replace with motto renders above when starting new zones:

| File | Notes |
| --- | --- |
| `nsfwdroid-vesper-full-1200x628.png` | Full-body Vesper + droid |
| `nsfwdroid-phone-1200x628.png` | Phone mock |
| `nsfwdroid-vesper-*-1200x628.png` | Outfit experiments |

## Source art

| File | Role |
| --- | --- |
| `vesper-mature-bust-3x4.jpg` | Mature Vesper bust for leaderboard + native layouts |
| `nsfwdroid-key-art.jpg` | Standing key art (older size cuts) |

## Which ExoClick campaign type to pick

Your dashboard lists **campaign / zone types**, not our internal filenames. For this phone-collage creative:

| Pick this in ExoClick | Upload | Notes |
| --- | --- | --- |
| **Native ad** | `nsfwdroid-phone-collage-exoclick-native-1x1.jpg` | Best match for motto + phone. Set image aspect **1:1** in the variation. Add title + brand + landing URL. |
| **728x90** | `nsfwdroid-phone-collage-728x90.png` | Fixed leaderboard; exact pixels. |
| **300x500** | `nsfwdroid-phone-collage-300x500.png` | Fixed medium tower. |
| **900x250** | `nsfwdroid-phone-collage-900x250.png` | Large horizontal footer-style. |

Skip for this static art (different specs): popunder, fullpage interstitial, direct link, email clicks, **vertical video / video**, push (**192×192** icon + **720×480** hero are separate assets).

## ExoClick upload

1. Advertiser dashboard → **Create campaign** → pick format matching file size.
2. **Destination URL:** `https://www.nsfwdroid.com/` (or `/browse`, `/nsfw-web-mobile-gaming` for motto landing tests).
3. Upload the matching PNG; enable age targeting per your account policy.
4. Site-side serving (footer banner zones) is separate — see [exoclick-setup.md](exoclick-setup.md).