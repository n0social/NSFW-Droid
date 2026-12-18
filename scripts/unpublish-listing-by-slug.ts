/**
 * Remove one catalog listing by slug (author opt-out / compliance).
 * Rejects the linked ingest candidate so itch/Steam ingest does not re-publish.
 *
 *   npx tsx scripts/unpublish-listing-by-slug.ts <slug>           # dry-run
 *   npx tsx scripts/unpublish-listing-by-slug.ts <slug> --apply
 *
 * On droplet (PGlite not open while app runs):
 *   sudo /var/www/nsfwdroid/scripts/catalog-maintenance.sh -- \
 *     npx --yes tsx scripts/unpublish-listing-by-slug.ts <slug> --apply
 */
import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { closeCatalogDb, getDb } from "../src/db";
import { candidates, listings } from "../src/db/schema";
import { rejectCandidate } from "../src/lib/review";

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--apply");
  const apply = process.argv.includes("--apply");
  const slug = args[0]?.trim();
  if (!slug) {
    console.error("Usage: unpublish-listing-by-slug.ts <slug> [--apply]");
    process.exit(2);
  }

  const db = await getDb();
  const [listing] = await db.select().from(listings).where(eq(listings.slug, slug)).limit(1);
  if (!listing) {
    console.log(JSON.stringify({ ok: false, reason: "not_found", slug }, null, 2));
    await closeCatalogDb();
    process.exit(1);
  }

  let candidateRejected = false;
  if (listing.source && listing.externalId) {
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(and(eq(candidates.source, listing.source), eq(candidates.externalId, listing.externalId)))
      .limit(1);
    if (candidate && candidate.reviewStatus === "approved") {
      if (apply) {
        await rejectCandidate(candidate.id, "author_opt_out", `unpublish_slug:${slug}`);
        candidateRejected = true;
      }
    }
  }

  if (apply) {
    await db.delete(listings).where(eq(listings.id, listing.id));
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        apply,
        slug,
        listingId: listing.id,
        title: listing.title,
        source: listing.source,
        externalId: listing.externalId,
        candidateRejected,
        removed: apply,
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