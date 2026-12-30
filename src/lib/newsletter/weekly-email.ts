import { newsletterPublicBaseUrl } from "@/lib/newsletter/config";
import type { WeeklyPick } from "@/lib/newsletter/picks";
import { resolveListingCoverUrl } from "@/lib/social/cover-url";

const STAR_BASE = "https://www.nsfwdroid.com/newsletter/stars";

type Tier = "gold" | "silver" | "bronze" | "default";

const STAR_IMG: Record<"gold" | "silver" | "bronze", string> = {
  gold: `${STAR_BASE}/gold-star.png`,
  silver: `${STAR_BASE}/silver-star.png`,
  bronze: `${STAR_BASE}/bronze-star.png`,
};

const TIER_META: Record<
  Tier,
  { label: string; accent: string; cardBg: string; frameGlow: string; borderImg: string | null }
> = {
  gold: {
    label: "Gold pick",
    accent: "#FBBF24",
    cardBg: "background:linear-gradient(145deg,#3B0764 0%,#581C87 50%,#7C2D1244 100%);",
    frameGlow: "box-shadow:0 0 0 2px #FBBF24,0 0 24px #F59E0B66,0 8px 28px #00000055;",
    borderImg: `${STAR_BASE}/frame-gold.png`,
  },
  silver: {
    label: "Silver pick",
    accent: "#E5E7EB",
    cardBg: "background:linear-gradient(145deg,#2E1065 0%,#3B0764 100%);",
    frameGlow: "box-shadow:0 0 0 2px #E5E7EB,0 0 16px #9CA3AF55,0 6px 20px #00000044;",
    borderImg: `${STAR_BASE}/frame-silver.png`,
  },
  bronze: {
    label: "Bronze pick",
    accent: "#F59E0B",
    cardBg: "background:linear-gradient(145deg,#2E1065 0%,#43140755 100%);",
    frameGlow: "box-shadow:0 0 0 2px #D97706,0 0 14px #B4530955,0 6px 18px #00000044;",
    borderImg: `${STAR_BASE}/frame-bronze.png`,
  },
  default: {
    label: "Community favorite",
    accent: "#C4B5FD",
    cardBg: "background:#2E106588;",
    frameGlow: "box-shadow:0 0 0 1px #A78BFA55,0 4px 14px #00000033;",
    borderImg: null,
  },
};

const FONT =
  '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';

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

function tierForRank(rank: number): Tier {
  if (rank === 1) return "gold";
  if (rank === 2) return "silver";
  if (rank === 3) return "bronze";
  return "default";
}

function starIconsHtml(tier: Tier, size: "sm" | "md" = "sm"): string {
  const dim = size === "md" ? 20 : tier === "gold" ? 18 : 16;
  if (tier === "gold") {
    return [STAR_IMG.gold, STAR_IMG.gold, STAR_IMG.gold]
      .map(
        (src) =>
          `<img src="${src}" alt="" width="${dim}" height="${dim}" style="display:inline-block;vertical-align:middle;margin:0 2px;border:0;" />`,
      )
      .join("");
  }
  if (tier === "silver" || tier === "bronze") {
    const src = tier === "silver" ? STAR_IMG.silver : STAR_IMG.bronze;
    return [src, src]
      .map(
        (s) =>
          `<img src="${s}" alt="" width="${dim}" height="${dim}" style="display:inline-block;vertical-align:middle;margin:0 2px;border:0;" />`,
      )
      .join("");
  }
  return `<img src="${STAR_BASE}/accent-star.png" alt="" width="12" height="12" style="display:inline-block;vertical-align:middle;border:0;opacity:0.9;" />`;
}

function coverImage(pick: WeeklyPick, maxWidth: number, minHeight: number): string {
  const title = escapeHtml(pick.title);
  const coverUrl = resolveListingCoverUrl(pick.coverImageUrl);
  if (coverUrl) {
    return `<img src="${escapeHtml(coverUrl)}" alt="" width="${maxWidth}" style="display:block;width:100%;max-width:${maxWidth}px;height:auto;border:0;vertical-align:middle;" />`;
  }
  return `<div style="width:100%;max-width:${maxWidth}px;min-height:${minHeight}px;background:linear-gradient(135deg,#3B0764,#831843);color:#F9A8D4;font:700 15px/1.35 ${FONT};padding:16px;text-align:center;box-sizing:border-box;">${title}</div>`;
}

function frameBar(tier: Tier, width: number): string {
  const border = TIER_META[tier].borderImg;
  if (!border) return "";
  return `<tr>
    <td style="padding:0;line-height:0;font-size:0;">
      <img src="${border}" alt="" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;" />
    </td>
  </tr>`;
}

function ctaButton(href: string, label = "View game"): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;">
    <tr>
      <td style="border-radius:999px;background:linear-gradient(90deg,#C026D3,#FF4D8D);">
        <a href="${href}" style="display:inline-block;padding:10px 18px;font:700 13px/1 ${FONT};color:#FFFFFF;text-decoration:none;letter-spacing:0.02em;">${label}</a>
      </td>
    </tr>
  </table>`;
}

function rankBadge(rank: number, tier: Tier): string {
  const meta = TIER_META[tier];
  return `<span style="display:inline-block;padding:4px 10px;border-radius:999px;font:700 11px/1 ${FONT};letter-spacing:0.06em;text-transform:uppercase;color:${meta.accent};border:1px solid ${meta.accent}88;background:#14061C99;">#${rank} · ${meta.label}</span>`;
}

function goldSpotlightRow(pick: WeeklyPick, base: string): string {
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const tier: Tier = "gold";
  const meta = TIER_META[tier];
  const imgW = 536;

  return `
    <tr>
      <td style="padding:0 0 22px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${meta.cardBg}border-radius:16px;border:1px solid ${meta.accent}66;overflow:hidden;">
          <tr>
            <td style="padding:20px 20px 8px;text-align:center;">
              ${rankBadge(1, tier)}
              <p style="margin:10px 0 0;font:800 22px/1.25 ${FONT};color:#FDF4FF;text-align:center;">
                ${starIconsHtml(tier, "md")}
              </p>
              <h2 style="margin:8px 0 0;font:800 24px/1.25 ${FONT};color:#FF4D8D;text-align:center;">
                <a href="${href}" style="color:#FF4D8D;text-decoration:none;">${title}</a>
              </h2>
            </td>
          </tr>
          <tr>
            <td style="padding:0 20px 20px;text-align:center;">
              <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="border-radius:12px;overflow:hidden;${meta.frameGlow}">
                ${frameBar(tier, imgW)}
                <tr>
                  <td style="padding:0;background:#14061C;line-height:0;">
                    <a href="${href}" style="text-decoration:none;">${coverImage(pick, imgW, 180)}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:14px 8px 0;font:15px/1.5 ${FONT};color:#E9D5FF;text-align:center;max-width:420px;">
                The community&rsquo;s #1 this week — tap through for tags, store links, and more.
              </p>
              <div style="text-align:center;">${ctaButton(href, "Open top pick")}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

function listPickRow(pick: WeeklyPick, base: string): string {
  const tier = tierForRank(pick.rank);
  const meta = TIER_META[tier];
  const href = gameUrl(pick.slug, base);
  const title = escapeHtml(pick.title);
  const imgW = tier === "silver" || tier === "bronze" ? 176 : 160;
  const minH = tier === "silver" || tier === "bronze" ? 98 : 90;

  return `
    <tr class="pick-row">
      <td class="pick-row-gap" style="padding:0 0 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${meta.cardBg}border-radius:14px;border:1px solid ${meta.accent}44;">
          <tr>
            <td style="padding:12px 14px 0;">${rankBadge(pick.rank, tier)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px 14px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="pick-img-cell stack-column" style="vertical-align:top;width:${imgW + 8}px;padding-right:14px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="border-radius:10px;overflow:hidden;${meta.frameGlow}">
                      ${frameBar(tier, imgW)}
                      <tr>
                        <td style="padding:0;line-height:0;background:#14061C;">
                          <a href="${href}" style="text-decoration:none;">${coverImage(pick, imgW, minH)}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="pick-text-cell stack-column" style="vertical-align:middle;">
                    <p style="margin:0 0 8px;line-height:1;">${starIconsHtml(tier)}</p>
                    <p class="pick-title" style="margin:0 0 6px;font:700 ${tier === "silver" || tier === "bronze" ? "17px" : "16px"}/1.35 ${FONT};color:#FDF4FF;">
                      <a href="${href}" style="color:#FDF4FF;text-decoration:none;">${title}</a>
                    </p>
                    ${ctaButton(href, "View game")}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

function sectionDivider(label?: string): string {
  const stars = [STAR_IMG.gold, STAR_IMG.silver, STAR_IMG.bronze]
    .map(
      (s) =>
        `<img src="${s}" alt="" width="11" height="11" style="display:inline-block;margin:0 4px;border:0;vertical-align:middle;opacity:0.85;" />`,
    )
    .join("");
  const text = label
    ? `<span style="font:600 11px/1 ${FONT};letter-spacing:0.12em;text-transform:uppercase;color:#E879F9;vertical-align:middle;margin:0 8px;">${escapeHtml(label)}</span>`
    : "";
  return `<tr>
    <td style="padding:6px 0 18px;text-align:center;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="width:28%;height:1px;background:linear-gradient(90deg,transparent,#A855F780);font-size:0;line-height:0;">&nbsp;</td>
          <td style="text-align:center;white-space:nowrap;">${stars}${text}${stars}</td>
          <td style="width:28%;height:1px;background:linear-gradient(90deg,#A855F780,transparent);font-size:0;line-height:0;">&nbsp;</td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function masthead(): string {
  return `<tr>
    <td style="padding:0 0 20px;text-align:center;">
      <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto;">
        <tr>
          <td style="padding:10px 18px;border-radius:999px;background:#2E106588;border:1px solid #A855F766;">
            <span style="font:800 18px/1 ${FONT};letter-spacing:-0.02em;color:#FDF4FF;">NSFW </span>
            <span style="font:800 18px/1 ${FONT};letter-spacing:-0.02em;color:#FF4D8D;">Droid</span>
            <span style="font:600 11px/1 ${FONT};letter-spacing:0.14em;text-transform:uppercase;color:#E879F9;margin-left:10px;">Weekly</span>
          </td>
        </tr>
      </table>
      <p style="margin:14px 0 0;font:600 12px/1.4 ${FONT};color:#E879F9;text-transform:uppercase;letter-spacing:0.1em;">Members&rsquo; favorites</p>
      <p class="hero-subcopy" style="margin:10px 16px 0;font:15px/1.55 ${FONT};color:#E9D5FF;max-width:480px;">
        Six games the community loved this week — gold, silver, and bronze picks up top, plus more worth a look.
      </p>
    </td>
  </tr>`;
}

export function renderWeeklyNewsletterHtml(opts: {
  picks: WeeklyPick[];
  unsubscribeUrl: string;
}): string {
  const base = newsletterPublicBaseUrl();
  const byRank = [...opts.picks].sort((a, b) => a.rank - b.rank);
  const gold = byRank.find((p) => p.rank === 1);
  const rest = byRank.filter((p) => p.rank !== 1);

  const spotlight = gold ? goldSpotlightRow(gold, base) : "";
  const listRows = rest.map((p) => listPickRow(p, base)).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>NSFW Droid — weekly picks</title>
  <style type="text/css">
    .email-container { width: 100% !important; max-width: 600px !important; }
    img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
    a { color: #FF4D8D; }
    @media only screen and (max-width: 480px) {
      .outer-pad { padding: 20px 12px !important; }
      .hero-subcopy { margin: 10px 8px 0 !important; font-size: 14px !important; }
      .pick-row-gap { padding: 0 0 16px !important; }
      .stack-column,
      .pick-img-cell,
      .pick-text-cell {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }
      .pick-img-cell { padding: 0 0 12px !important; text-align: center !important; }
      .pick-text-cell { padding: 0 !important; text-align: left !important; }
      .footer-block { padding: 20px 0 0 !important; font-size: 11px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#14061C;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    This week&rsquo;s top NSFW games on NSFW Droid${gold ? ` — #1: ${escapeHtml(gold.title)}` : ""}.
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(165deg,#14061C 0%,#2E1065 42%,#831843 100%);min-height:100%;">
    <tr>
      <td align="center" class="outer-pad" style="padding:36px 16px 40px;">
        <table role="presentation" class="email-container" width="100%" style="max-width:600px;" cellpadding="0" cellspacing="0">
          ${masthead()}
          ${sectionDivider()}
          ${spotlight}
          ${rest.length ? sectionDivider("Also this week") : ""}
          ${listRows}
          <tr>
            <td class="footer-block" style="padding:24px 0 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#14061C99;border-radius:12px;border:1px solid #7C3AED44;">
                <tr>
                  <td style="padding:18px 16px;font:12px/1.65 ${FONT};color:#C4B5FD;text-align:center;">
                    <p style="margin:0 0 10px;">18+ only. Catalog links only — purchases happen on partner stores.</p>
                    <p style="margin:0 0 10px;">
                      <a href="${base}/affiliate" style="color:#FF4D8D;text-decoration:none;font-weight:600;">Affiliate disclosure</a>
                      <span style="color:#6B7280;"> · </span>
                      <a href="${base}" style="color:#FF4D8D;text-decoration:none;font-weight:600;">nsfwdroid.com</a>
                    </p>
                    <p style="margin:0;">
                      <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#A78BFA;text-decoration:underline;">Unsubscribe</a>
                    </p>
                  </td>
                </tr>
              </table>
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
    .map((p) => `${p.title} — ${gameUrl(p.slug, base)}`);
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