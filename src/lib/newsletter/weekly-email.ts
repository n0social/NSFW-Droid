import { newsletterPublicBaseUrl } from "@/lib/newsletter/config";
import type { WeeklyPick } from "@/lib/newsletter/picks";
import {
  VESPER_COVER_FALLBACK_SRC,
  isVesperCoverFallbackUrl,
} from "@/lib/listing-cover-fallback";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";

const FONT =
  '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';

const GOLD = "#FBBF24";
const GOLD_BORDER = `3px solid ${GOLD}`;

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

function vesperCoverUrl(base: string): string {
  return resolveListingCoverUrl(VESPER_COVER_FALLBACK_SRC) ?? `${base}${VESPER_COVER_FALLBACK_SRC}`;
}

function pickCoverSrc(pick: WeeklyPick): string | null {
  return resolveListingCoverUrl(pick.coverImageUrl);
}

function rankLabel(rank: number): string {
  return `<p style="margin:0 0 10px;font:15px/1.3 ${FONT};color:#FDF4FF;"><strong>#${rank} Game</strong></p>`;
}

function coverImg(src: string, width: number, alt: string): string {
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;" />`;
}

function topThreeCoverBlock(pick: WeeklyPick, base: string, gameW: number, vesperW: number): string {
  const vesperSrc = vesperCoverUrl(base);
  const title = escapeHtml(pick.title);
  const gameSrc = pickCoverSrc(pick);
  const useVesperOnly =
    isVesperCoverFallbackUrl(pick.coverImageUrl) || !gameSrc || gameSrc === vesperSrc;

  if (useVesperOnly) {
    return coverImg(vesperSrc, gameW + vesperW, "Vesper");
  }

  const gameCell = coverImg(gameSrc, gameW, title);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td style="vertical-align:middle;padding-right:8px;">${gameCell}</td>
      <td width="${vesperW + 8}" style="vertical-align:middle;width:${vesperW}px;">
        ${coverImg(vesperSrc, vesperW, "Vesper")}
      </td>
    </tr>
  </table>`;
}

function pickRow(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const topThree = pick.rank <= 3;
  const imgW = pick.rank === 1 ? 220 : 188;
  const vesperW = pick.rank === 1 ? 88 : 72;
  const outerBorder = topThree ? GOLD_BORDER : "1px solid #A78BFA55";
  const outerPad = topThree ? "12px" : "10px 12px";
  const rowGap = pick.rank === 1 ? "0 0 16px" : "0 0 12px";

  const coverBlock = topThree
    ? topThreeCoverBlock(pick, base, imgW, vesperW)
    : (() => {
        const src = pickCoverSrc(pick);
        return src
          ? coverImg(src, 160, pick.title)
          : `<div style="max-width:160px;min-height:90px;background:linear-gradient(135deg,#3B0764,#831843);border-radius:8px;padding:10px;font:600 13px/1.3 ${FONT};color:#F9A8D4;">${title}</div>`;
      })();

  return `
    <tr>
      <td style="padding:${rowGap};">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:${outerBorder};border-radius:12px;background:#2E106566;">
          <tr>
            <td style="padding:${outerPad};">
              ${rankLabel(pick.rank)}
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="stack-img" style="vertical-align:top;padding-right:12px;">
                    <a href="${href}" style="text-decoration:none;">${coverBlock}</a>
                  </td>
                  <td class="stack-text" style="vertical-align:middle;">
                    <p style="margin:0;font:700 ${topThree ? "17px" : "15px"}/1.35 ${FONT};color:#FDF4FF;">
                      <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${title}</a>
                    </p>
                  </td>
                </tr>
              </table>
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
  const rows = byRank.map((p) => pickRow(p, base)).join("");
  const first = byRank[0];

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
      .stack-img, .stack-text { display:block !important; width:100% !important; }
      .stack-img { padding:0 0 10px !important; }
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
          ${rows}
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
  return `NSFW Droid — weekly favorites\n\n${lines.join("\n")}\n\n18+ only.\nAffiliate disclosure: ${base}/affiliate\nUnsubscribe: ${opts.unsubscribeUrl}`;
}

export function renderConfirmSubscriptionHtml(opts: { confirmUrl: string }): string {
  return `<!DOCTYPE html>
<html lang="en"><body style="font-family:system-ui,sans-serif;background:#14061C;color:#FDF4FF;padding:24px;">
  <p style="color:#E9D5FF;">Confirm your subscription to NSFW Droid's weekly favorite games list (18+).</p>
  <p><a href="${escapeHtml(opts.confirmUrl)}" style="display:inline-block;background:linear-gradient(90deg,#C026D3,#FF4D8D);color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Confirm subscription</a></p>
  <p style="font-size:12px;color:#A78BFA;">If you didn't request this, ignore this email.</p>
</body></html>`;
}