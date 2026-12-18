/**
 * Point listings with missing or unreachable store covers at the Vesper fallback asset.
 *
 * Dry-run by default; pass --apply to persist.
 *
 * Env:
 *   COVER_SWEEP_LIMIT — max listings to probe (default 0 = all non-stale)
 *   COVER_SWEEP_DELAY_MS — pause between probes (default 250)
 */
import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { closeCatalogDb, getDb } from "../src/db";
import { listings } from "../src/db/schema";
import {
  artworkSourceForStoredCover,
  isVesperCoverFallbackUrl,
  VESPER_COVER_FALLBACK_SRC,
} from "../src/lib/listing-cover-fallback";
import { probeCoverImageUrl } from "../src/lib/listing-cover-probe";

function sweepLimit(): number {
  const n = Number(process.env.COVER_SWEEP_LIMIT ?? "0");
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function delayMs() {
  return Number(process.env.COVER_SWEEP_DELAY_MS ?? "250");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function coverNeedsFallback(
  coverImageUrl: string | null,
  officialUrl: string,
): Promise<{ needs: boolean; reason: string }> {
  const cover = coverImageUrl?.trim() || "";
  if (isVesperCoverFallbackUrl(cover)) {
    return { needs: false, reason: "already_fallback" };
  }
  if (!cover) {
    return { needs: true, reason: "missing" };
  }
  const ok = await probeCoverImageUrl(cover, {
    referer: officialUrl.trim() || undefined,
  });
  if (!ok) {
    return { needs: true, reason: "probe_failed" };
  }
  return { needs: false, reason: "ok" };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const limit = sweepLimit();
  const db = await getDb();

  const rows = await db
    .select()
    .from(listings)
    .where(and(eq(listings.catalogStale, false)));
  const toScan = limit > 0 ? rows.slice(0, limit) : rows;

  const updates: {
    slug: string;
    title: string;
    reason: string;
    previous: string | null;
  }[] = [];

  for (const row of toScan) {
    const { needs, reason } = await coverNeedsFallback(row.coverImageUrl, row.officialUrl);
    if (needs) {
      updates.push({
        slug: row.slug,
        title: row.title,
        reason,
        previous: row.coverImageUrl,
      });
      if (apply) {
        await db
          .update(listings)
          .set({
            coverImageUrl: VESPER_COVER_FALLBACK_SRC,
            artworkSource: artworkSourceForStoredCover(VESPER_COVER_FALLBACK_SRC),
            updatedAt: new Date(),
          })
          .where(eq(listings.id, row.id));
      }
    }
    if (delayMs() > 0) await sleep(delayMs());
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        apply,
        scanned: toScan.length,
        totalCandidates: rows.length,
        needsFallback: updates.length,
        updates,
      },
      null,
      2,
    ),
  );

  await closeCatalogDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});