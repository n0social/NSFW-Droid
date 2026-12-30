/**
 * One-off ops: send weekly HTML to NEWSLETTER_TEST_TO or ALERT_EMAIL_TO.
 * Production: touch deploy/.run-newsletter-resend and sudo nsfwdroid-deploy-release.sh
 * (runs while catalog is open as www-data; see deploy/nsfwdroid-deploy-release.sh).
 *
 * Optional env: NEWSLETTER_IMAGE_TEST_FIXTURE=1, NEWSLETTER_RANK_END_AT (replay window end),
 * NEWSLETTER_TEST_SUBJECT_SUFFIX.
 */
import "dotenv/config";
import { closeCatalogDb, getDb } from "../src/db";
import {
  assertNewsletterSigningSecretProduction,
  newsletterPublicBaseUrl,
  WEEKLY_NEWSLETTER_SUBJECT,
} from "../src/lib/newsletter/config";
import { fetchWeeklyNewsletterPicks, type WeeklyPick } from "../src/lib/newsletter/picks";
import { sendNewsletterEmail } from "../src/lib/newsletter/send-email";
import { createUnsubscribeToken } from "../src/lib/newsletter/tokens";
import {
  renderWeeklyNewsletterHtml,
  renderWeeklyNewsletterText,
} from "../src/lib/newsletter/weekly-email";

function fixturePicks(): WeeklyPick[] {
  const base =
    "https://www.nsfwdroid.com/mascot/vesper/vesper-bikini-cover-fallback.jpg";
  return [1, 2, 3, 4, 5, 6].map((rank) => ({
    rank,
    listingId: `fixture-${rank}`,
    slug: `fixture-${rank}`,
    title: `Image test pick #${rank}`,
    coverImageUrl: rank === 1 ? base : `https://www.nsfwdroid.com/newsletter/stars/gold-star.png`,
    views: 10 - rank,
    clicks: rank,
    score: 20 - rank,
  }));
}

async function main() {
  const to = process.env.NEWSLETTER_TEST_TO?.trim() || process.env.ALERT_EMAIL_TO?.trim();
  if (!to) {
    console.error("[newsletter-image-test] missing NEWSLETTER_TEST_TO or ALERT_EMAIL_TO");
    process.exit(1);
  }
  assertNewsletterSigningSecretProduction("newsletter-image-test");
  const useFixture = process.env.NEWSLETTER_IMAGE_TEST_FIXTURE === "1";
  let picks: WeeklyPick[];
  if (useFixture) {
    picks = fixturePicks();
  } else {
    const db = await getDb();
    const result = await fetchWeeklyNewsletterPicks(db);
    picks = result.picks;
    await closeCatalogDb();
  }
  if (!picks.length) {
    console.error("[newsletter-image-test] no picks");
    process.exit(1);
  }
  const base = newsletterPublicBaseUrl();
  const testSubId = "00000000-0000-0000-0000-00000000cafe";
  const unsub = `${base}/api/newsletter/unsubscribe?token=${encodeURIComponent(createUnsubscribeToken(testSubId))}`;
  const subjectSuffix = process.env.NEWSLETTER_TEST_SUBJECT_SUFFIX?.trim();
  const subject = subjectSuffix
    ? `${WEEKLY_NEWSLETTER_SUBJECT} ${subjectSuffix}`
    : WEEKLY_NEWSLETTER_SUBJECT;
  const result = await sendNewsletterEmail(
    {
      to,
      subject,
      html: renderWeeklyNewsletterHtml({ picks, unsubscribeUrl: unsub }),
      text: renderWeeklyNewsletterText({ picks, unsubscribeUrl: unsub }),
      listUnsubscribeUrl: unsub,
    },
    "newsletter-image-test",
  );
  console.log(
    JSON.stringify(
      {
        pickCount: picks.length,
        ok: result.ok,
        messageId: result.ok ? result.messageId : undefined,
        error: result.ok ? undefined : result.error,
      },
      null,
      2,
    ),
  );
  if (!result.ok) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});