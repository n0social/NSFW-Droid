import { newsletterPublicBaseUrl } from "@/lib/newsletter/config";
import type { WeeklyPick } from "@/lib/newsletter/picks";
import { VESPER_COVER_FALLBACK_SRC } from "@/lib/listing-cover-fallback";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const GOLD = "#E8C872";
const FRAME_W = 360;
const FRAME_H = 518;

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

function vesperCoverUrl(base: string): string {
  return resolveListingCoverUrl(VESPER_COVER_FALLBACK_SRC) ?? `${base}${VESPER_COVER_FALLBACK_SRC}`;
}

function pickCoverSrc(pick: WeeklyPick): string | null {
  return resolveListingCoverUrl(pick.coverImageUrl);
}

function rankLabel(rank: number, sizePx: number): string {
  return `<p style="margin:0 0 8px;font:15px/1.3 ${FONT};color:${GOLD};text-align:center;"><strong style="font-size:${sizePx}px;color:${GOLD};">#${rank} Game</strong></p>`;
}

function coverImg(src: string, width: number, alt: string): string {
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;margin:0 auto;" />`;
}

function pickCoverOrFallback(pick: WeeklyPick, width: number): string {
  const src = pickCoverSrc(pick);
  if (src) return coverImg(src, width, pick.title);
  return `<div style="max-width:${width}px;min-height:90px;margin:0 auto;background:linear-gradient(135deg,#3B0764,#831843);border-radius:8px;padding:10px;font:600 13px/1.3 ${FONT};color:#F9A8D4;text-align:center;">${escapeHtml(pick.title)}</div>`;
}

function goldFrameBlock(base: string, innerHtml: string): string {
  const frame = escapeHtml(ornamentUrl(base, "gold-frame.png"));
  return `<table role="presentation" class="hero-frame" width="${FRAME_W}" cellpadding="0" cellspacing="0" background="${frame}" style="width:${FRAME_W}px;max-width:100%;background-image:url('${frame}');background-repeat:no-repeat;background-position:center;background-size:100% 100%;">
    <tr>
      <td align="center" valign="middle" style="height:${FRAME_H}px;padding:96px 74px 88px;">
        ${innerHtml}
      </td>
    </tr>
  </table>`;
}

function heroPick(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const inner = `
    ${rankLabel(pick.rank, 20)}
    <a href="${href}" style="text-decoration:none;">${pickCoverOrFallback(pick, 168)}</a>
    <p style="margin:10px 0 0;font:700 15px/1.35 ${FONT};color:#FDF4FF;text-align:center;">
      <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${title}</a>
    </p>`;
  return `
    <tr>
      <td align="center" style="padding:0 0 18px;">
        ${goldFrameBlock(base, inner)}
      </td>
    </tr>`;
}

function podiumCell(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  return `
    <td class="podium-cell" width="33%" valign="top" style="width:33%;padding:6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${GOLD};background:#2E106566;">
        <tr>
          <td align="center" style="padding:10px 8px 12px;">
            ${rankLabel(pick.rank, 14)}
            <a href="${href}" style="text-decoration:none;">${pickCoverOrFallback(pick, 140)}</a>
            <p style="margin:8px 0 0;font:700 12px/1.35 ${FONT};color:#FDF4FF;text-align:center;">
              <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${title}</a>
            </p>
          </td>
        </tr>
      </table>
    </td>`;
}

function podiumRow(picks: WeeklyPick[], base: string): string {
  if (!picks.length) return "";
  const cells = picks.map((p) => podiumCell(p, base)).join("");
  const pad = picks.length < 3 ? `<td class="podium-cell" width="33%" style="width:33%;padding:6px;"></td>`.repeat(3 - picks.length) : "";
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

function vesperPanel(base: string): string {
  const vesper = vesperCoverUrl(base);
  const tl = escapeHtml(ornamentUrl(base, "leaflet-tl.png"));
  const tr = escapeHtml(ornamentUrl(base, "leaflet-tr.png"));
  const bl = escapeHtml(ornamentUrl(base, "leaflet-bl.png"));
  const br = escapeHtml(ornamentUrl(base, "leaflet-br.png"));
  const leaf = (src: string) =>
    `<img src="${src}" alt="" width="72" style="display:block;width:72px;height:auto;border:0;" />`;

  return `
    <tr>
      <td style="padding:18px 0 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${GOLD};background:#1A0A24;">
          <tr>
            <td width="72" valign="top" style="width:72px;line-height:0;">${leaf(tl)}</td>
            <td></td>
            <td width="72" valign="top" align="right" style="width:72px;line-height:0;">${leaf(tr)}</td>
          </tr>
          <tr>
            <td></td>
            <td align="center" style="padding:4px 12px 8px;">
              <img src="${escapeHtml(vesper)}" alt="Vesper" width="132" style="display:block;width:132px;max-width:132px;height:auto;border:0;margin:0 auto 12px;" />
              <p style="margin:0 8px;font:14px/1.55 ${FONT};color:#FDF4FF;text-align:center;">
                This week’s favorite NSFW games from the catalog. Tap a cover to open its page.
              </p>
            </td>
            <td></td>
          </tr>
          <tr>
            <td width="72" valign="bottom" style="width:72px;line-height:0;">${leaf(bl)}</td>
            <td></td>
            <td width="72" valign="bottom" align="right" style="width:72px;line-height:0;">${leaf(br)}</td>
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
      .hero-frame td { height:auto !important; padding:72px 48px 68px !important; }
      .podium-cell { display:block !important; width:100% !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#14061C;">
  <div style="display:none;max-height:0;overflow:hidden;">${first ? escapeHtml(first.title) : "Weekly picks"}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#14061C;">
    <tr>
      <td align="center" class="outer-pad" style="padding:28px 14px;">
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 0 18px;text-align:center;font:700 18px/1.3 ${FONT};color:#FF4D8D;">
              NSFW Droid — weekly favorites
            </td>
          </tr>
          ${hero ? heroPick(hero, base) : ""}
          ${podiumRow(nextThree, base)}
          ${podiumRow(rest, base)}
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
  const lines = [...opts.picks]
    .sort((a, b) => a.rank - b.rank)
    .map((p) => `#${p.rank} Game — ${p.title} — ${gameUrl(p.slug, base)}`);
  return `NSFW Droid — weekly favorites\n\n${lines.join("\n")}\n\nThis week’s favorite NSFW games from the catalog.\n\n18+ only.\nAffiliate disclosure: ${base}/affiliate\nUnsubscribe: ${opts.unsubscribeUrl}`;
}

export function renderConfirmSubscriptionHtml(opts: { confirmUrl: string }): string {
  return `<!DOCTYPE html>
<html lang="en"><body style="font-family:system-ui,sans-serif;background:#14061C;color:#FDF4FF;padding:24px;">
  <p style="color:#E9D5FF;">Confirm your subscription to NSFW Droid's weekly favorite games list (18+).</p>
  <p><a href="${escapeHtml(opts.confirmUrl)}" style="display:inline-block;background:linear-gradient(90deg,#C026D3,#FF4D8D);color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Confirm subscription</a></p>
  <p style="font-size:12px;color:#A78BFA;">If you didn't request this, ignore this email.</p>
</body></html>`;
}
