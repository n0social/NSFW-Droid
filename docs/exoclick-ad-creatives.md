# ExoClick ad creatives

Traffic-buy banners for **https://www.nsfwdroid.com**. Destination URL is set in the ExoClick campaign type, not baked into these images (except `nsfwdroid.com` branding).

**Motto (Dec 2025):** `#1 Site for NSFW Web & Mobile Gaming` — rendered on the standard and mature-Vesper sets below.

Regenerate after copy changes:

```bash
python3 scripts/render-exoclick-motto-banners.py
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

## ExoClick upload

1. Publisher dashboard → **Create campaign** → pick format matching file size.
2. **Destination URL:** `https://www.nsfwdroid.com/` (or `/browse`, `/nsfw-web-mobile-gaming` for motto landing tests).
3. Upload the matching PNG; enable age targeting per your account policy.
4. Site-side serving (footer banner zones) is separate — see [exoclick-setup.md](exoclick-setup.md).