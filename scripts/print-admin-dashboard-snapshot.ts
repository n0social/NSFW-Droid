#!/usr/bin/env npx tsx
/** CLI: visitor admin dashboard metrics (production — run via catalog-maintenance on droplet). */
import { getAdminDashboardSnapshot } from "@/lib/admin-dashboard";

async function main() {
  const audience = process.argv.includes("--all") ? "all" : "visitors";
  const snapshot = await getAdminDashboardSnapshot(audience);

  const summary = {
    generatedAt: snapshot.generatedAt,
    audience: snapshot.audience,
    catalog: snapshot.catalog,
    users: snapshot.users,
    analytics: snapshot.analytics,
    top: snapshot.top,
  };

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});