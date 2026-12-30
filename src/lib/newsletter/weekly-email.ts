import { newsletterPublicBaseUrl } from "@/lib/newsletter/config";
import type { WeeklyPick } from "@/lib/newsletter/picks";
import { VESPER_COVER_FALLBACK_SRC } from "@/lib/listing-cover-fallback";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const GOLD = "#E8C872";
const SILVER = "#D6D3D1";
const BRONZE = "#D97706";
const FRAME_W = 520;
const FRAME_H = 362;
const HERO_IMG_W = 448;
const HERO_IMG_H = 312;

type Medal = "gold" | "silver" | "bronze";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function gameUrl(slug: string, base: string): string {
  return `${base}/game/${encodeURIComponent(slug)}`;
}

function ornamentUrl(base: string, file: string): string {
  return `${base}/newsletter/ornaments/${file}`;
}

function starUrl(base: string, medal: Medal): string {
  return `${base}/newsletter/stars/${medal}-star.png`;
}

function frameUrl(base: string, medal: Medal): string {
  return `${base}/newsletter/stars/frame-${medal}.png`;
}

function medalForRank(rank: number): Medal | null {
  if (rank === 1) return "gold";
  if (rank === 2) return "silver";
  if (rank === 3) return "bronze";
  return null;
}

function medalColor(medal: Medal | null): string {
  if (medal === "silver") return SILVER;
  if (medal === "bronze") return BRONZE;
  return GOLD;
}

function vesperCoverUrl(base: string): string {
  return resolveListingCoverUrl(VESPER_COVER_FALLBACK_SRC) ?? `${base}${VESPER_COVER_FALLBACK_SRC}`;
}

function pickCoverSrc(pick: WeeklyPick): string | null {
  return resolveListingCoverUrl(pick.coverImageUrl);
}

function rankLabel(rank: number, sizePx: number, color: string): string {
  return `<p style="margin:0 0 8px;font:15px/1.3 ${FONT};color:${color};text-align:center;"><strong style="font-size:${sizePx}px;color:${color};">#${rank} Game</strong></p>`;
}

function starImg(base: string, medal: Medal, size: number): string {
  return `<img src="${escapeHtml(starUrl(base, medal))}" alt="" width="${size}" height="${size}" style="display:block;width:${size}px;height:${size}px;border:0;margin:0 auto 8px;" />`;
}

function portraitSize(width: number): { width: number; height: number } {
  return { width, height: Math.round(width * 1.35) };
}

function coverImg(src: string, width: number, alt: string): string {
  const { height } = portraitSize(width);
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" style="display:block;width:${width}px;height:${height}px;object-fit:cover;object-position:center;border:0;margin:0 auto;" />`;
}

function pickCoverOrFallback(pick: WeeklyPick, width: number): string {
  const { height } = portraitSize(width);
  const src = pickCoverSrc(pick);
  if (src) return coverImg(src, width, pick.title);
  return `<div style="width:${width}px;height:${height}px;margin:0 auto;background:linear-gradient(135deg,#3B0764,#831843);padding:10px;box-sizing:border-box;font:700 13px/1.3 ${FONT};color:#F9A8D4;text-align:center;">${escapeHtml(pick.title)}</div>`;
}

function framedCover(pick: WeeklyPick, base: string, width: number, medal: Medal | null): string {
  const cover = pickCoverOrFallback(pick, width);
  if (!medal) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;border:2px solid ${GOLD};">
      <tr><td align="center" style="padding:0;line-height:0;font-size:0;">${cover}</td></tr>
    </table>`;
  }
  const frame = escapeHtml(frameUrl(base, medal));
  const color = medalColor(medal);
  const outer = width + 16;
  const outerH = portraitSize(width).height + 16;
  return `<table role="presentation" width="${outer}" cellpadding="0" cellspacing="0" background="${frame}" style="margin:0 auto;width:${outer}px;height:${outerH}px;border:2px solid ${color};background-image:url('${frame}');background-repeat:no-repeat;background-position:center;background-size:100% 100%;">
    <tr>
      <td align="center" valign="middle" style="padding:6px;line-height:0;font-size:0;">${cover}</td>
    </tr>
  </table>`;
}

function portraitTitle(href: string, title: string, sizePx: number): string {
  return `<p style="margin:8px 0 0;font-family:${FONT};font-size:${sizePx}px;line-height:1.35;font-weight:800;color:#FDF4FF;text-align:center;">
    <strong style="font-weight:800;"><a href="${href}" style="color:#FDF4FF;text-decoration:none;font-weight:800;"><b>${title}</b></a></strong>
  </p>`;
}

function heroCover(pick: WeeklyPick): string {
  const src = pickCoverSrc(pick);
  if (src) {
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(pick.title)}" width="${HERO_IMG_W}" height="${HERO_IMG_H}" style="display:block;width:100%;max-width:${HERO_IMG_W}px;height:${HERO_IMG_H}px;object-fit:cover;object-position:center;border:0;margin:0 auto;" />`;
  }
  return `<div style="width:100%;max-width:${HERO_IMG_W}px;height:${HERO_IMG_H}px;margin:0 auto;background:linear-gradient(135deg,#3B0764,#831843);font:700 14px/1.3 ${FONT};color:#F9A8D4;text-align:center;padding:16px;box-sizing:border-box;">${escapeHtml(pick.title)}</div>`;
}

function goldFrameBlock(base: string, innerHtml: string): string {
  const frame = escapeHtml(ornamentUrl(base, "gold-frame-landscape.png"));
  return `<table role="presentation" class="hero-frame" width="${FRAME_W}" cellpadding="0" cellspacing="0" background="${frame}" style="width:${FRAME_W}px;max-width:100%;background-image:url('${frame}');background-repeat:no-repeat;background-position:center;background-size:100% 100%;">
    <tr>
      <td align="center" valign="middle" style="height:${FRAME_H}px;padding:24px 34px 24px 38px;line-height:0;font-size:0;">
        ${innerHtml}
      </td>
    </tr>
  </table>`;
}

function introBlock(hero: WeeklyPick | undefined, base: string): string {
  const title = hero ? escapeHtml(hero.title) : "This week’s top game";
  const href = hero ? gameUrl(hero.slug, base) : base;
  return `
    <tr>
      <td style="padding:0 8px 18px;text-align:center;">
        <p style="margin:0 0 8px;font:700 22px/1.3 ${FONT};color:${GOLD};">Members' favorites</p>
        <p style="margin:0 0 10px;font:700 18px/1.35 ${FONT};color:#FDF4FF;">
          <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${title}</a>
        </p>
        <p style="margin:0;font:14px/1.55 ${FONT};color:#E9D5FF;">
          Six games the community loved this week — the top rows shine with gold, silver, and bronze star frames.
        </p>
      </td>
    </tr>`;
}

function heroPick(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const inner = `<a href="${href}" style="text-decoration:none;">${heroCover(pick)}</a>`;
  return `
    <tr>
      <td align="center" style="padding:0 0 8px;">
        ${goldFrameBlock(base, inner)}
      </td>
    </tr>
    <tr>
      <td align="center" style="padding:0 8px 18px;">
        ${starImg(base, "gold", 28)}
        ${rankLabel(pick.rank, 18, GOLD)}
        ${portraitTitle(href, title, 16)}
      </td>
    </tr>`;
}

function podiumCell(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const medal = medalForRank(pick.rank);
  const color = medalColor(medal);
  const border = medal ? `2px solid ${color}` : `1px solid ${GOLD}`;
  return `
    <td class="podium-cell" width="33%" valign="top" style="width:33%;padding:6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:${border};background:#2E106566;">
        <tr>
          <td align="center" style="padding:10px 8px 12px;">
            ${medal ? starImg(base, medal, 28) : ""}
            ${rankLabel(pick.rank, 14, color)}
            <a href="${href}" style="text-decoration:none;">${framedCover(pick, base, 132, medal)}</a>
            ${portraitTitle(href, title, 14)}
          </td>
        </tr>
      </table>
    </td>`;
}

function podiumRow(picks: WeeklyPick[], base: string): string {
  if (!picks.length) return "";
  const cells = picks.map((p) => podiumCell(p, base)).join("");
  const pad =
    picks.length < 3
      ? `<td class="podium-cell" width="33%" style="width:33%;padding:6px;"></td>`.repeat(3 - picks.length)
      : "";
  return `
    <tr>
      <td style="padding:0 0 8px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            ${cells}${pad}
          </tr>
        </table>
      </td>
    </tr>`;
}

function alsoThisWeek(picks: WeeklyPick[], base: string): string {
  if (!picks.length) return "";
  const items = picks
    .map((pick) => {
      const href = gameUrl(pick.slug, base);
      return `<p style="margin:0 0 8px;font:14px/1.45 ${FONT};color:#FDF4FF;text-align:center;">
        <strong style="color:${GOLD};">#${pick.rank} Game</strong>
        · <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${escapeHtml(pick.title)}</a>
      </p>`;
    })
    .join("");
  return `
    <tr>
      <td style="padding:8px 8px 4px;">
        <p style="margin:0 0 10px;font:700 13px/1.3 ${FONT};color:#C4B5FD;text-align:center;">Also on this week's list</p>
        ${items}
      </td>
    </tr>`;
}

function vesperPanel(base: string): string {
  const vesper = vesperCoverUrl(base);
  return `
    <tr>
      <td style="padding:18px 0 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${GOLD};background:#1A0A24;">
          <tr>
            <td align="center" style="padding:22px 20px 24px;">
              <img src="${escapeHtml(vesper)}" alt="Vesper" width="132" style="display:block;width:132px;max-width:132px;height:auto;border:0;margin:0 auto 14px;" />
              <p style="margin:0 0 14px;font:15px/1.6 ${FONT};color:#FDF4FF;text-align:center;">
                Thank you for supporting NSFW Droid. Visit the site for the latest video game titles, and see what the community is playing now.
              </p>
              <a href="${base}" style="display:inline-block;background:linear-gradient(90deg,#C026D3,#FF4D8D);color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font:700 14px/1.2 ${FONT};">View the latest titles</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

export function renderWeeklyNewsletterHtml(opts: {
  picks: WeeklyPick[];
  unsubscribeUrl: string;
}): string {
  const base = newsletterPublicBaseUrl();
  const byRank = [...opts.picks].sort((a, b) => a.rank - b.rank);
  const hero = byRank[0];
  const nextThree = byRank.slice(1, 4);
  const rest = byRank.slice(4);
  const first = hero;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>NSFW Droid — weekly picks</title>
  <style type="text/css">
    .email-container { width:100% !important; max-width:560px !important; }
    img { border:0; -ms-interpolation-mode:bicubic; }
    @media only screen and (max-width:480px) {
      .outer-pad { padding:20px 12px !important; }
      .hero-frame { width:100% !important; }
      .hero-frame td { height:auto !important; padding:28px 32px !important; }
      .hero-frame img { width:100% !important; height:auto !important; object-fit:cover !important; }
      .podium-cell { display:block !important; width:100% !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#14061C;">
  <div style="display:none;max-height:0;overflow:hidden;">${first ? escapeHtml(first.title) : "Weekly picks"}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#2E1065" style="background:#2E1065;background:linear-gradient(165deg,#14061C 0%,#2E1065 45%,#831843 100%);min-height:100%;">
    <tr>
      <td align="center" class="outer-pad" style="padding:28px 14px;">
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0">
          ${introBlock(hero, base)}
          ${hero ? heroPick(hero, base) : ""}
          ${podiumRow(nextThree, base)}
          ${alsoThisWeek(rest, base)}
          ${vesperPanel(base)}
          <tr>
            <td style="padding:20px 0 0;font:12px/1.6 ${FONT};color:#C4B5FD;text-align:center;">
              <p style="margin:0 0 8px;">18+ only. Catalog links only.</p>
              <p style="margin:0 0 8px;">
                <a href="${base}/affiliate" style="color:#FF4D8D;">Affiliate disclosure</a>
                · <a href="${base}" style="color:#FF4D8D;">nsfwdroid.com</a>
              </p>
              <p style="margin:0;"><a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#A78BFA;">Unsubscribe</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderWeeklyNewsletterText(opts: {
  picks: WeeklyPick[];
  unsubscribeUrl: string;
}): string {
  const base = newsletterPublicBaseUrl();
  const byRank = [...opts.picks].sort((a, b) => a.rank - b.rank);
  const hero = byRank[0];
  const lines = byRank.map((p) => `#${p.rank} Game — ${p.title} — ${gameUrl(p.slug, base)}`);
  const heading = hero ? `Members' favorites\n${hero.title}` : "Members' favorites";
  return `${heading}\n\nSix games the community loved this week — the top rows shine with gold, silver, and bronze star frames.\n\n${lines.join("\n")}\n\nThank you for supporting NSFW Droid. Visit the site for the latest video game titles: ${base}\n\n18+ only.\nAffiliate disclosure: ${base}/affiliate\nUnsubscribe: ${opts.unsubscribeUrl}`;
}

export function renderConfirmSubscriptionHtml(opts: { confirmUrl: string }): string {
  return `<!DOCTYPE html>
<html lang="en"><body style="font-family:system-ui,sans-serif;background:#14061C;color:#FDF4FF;padding:24px;">
  <p style="color:#E9D5FF;">Confirm your subscription to NSFW Droid's weekly favorite games list (18+).</p>
  <p><a href="${escapeHtml(opts.confirmUrl)}" style="display:inline-block;background:linear-gradient(90deg,#C026D3,#FF4D8D);color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Confirm subscription</a></p>
  <p style="font-size:12px;color:#A78BFA;">If you didn't request this, ignore this email.</p>
</body></html>`;
}
