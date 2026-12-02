#!/usr/bin/env npx tsx
/** Visitor analytics rollup for agent reports (run on droplet inside maintenance wrapper). */
import { writeFileSync, mkdirSync } from "node:fs";
import { getAdminTrafficSnapshot } from "@/lib/admin-traffic";
import { getAdminDashboardSnapshot } from "@/lib/admin-dashboard";

const outPath = process.argv[2] ?? "/opt/cursor/artifacts/analytics-window.json";
const windowDays = Number(process.argv[3] ?? 21);

async function main() {
  const [traffic, dashboard] = await Promise.all([
    getAdminTrafficSnapshot(windowDays, "visitors"),
    getAdminDashboardSnapshot("visitors"),
  ]);
  const payload = {
    windowDays,
    traffic,
    dashboardSummary: {
      generatedAt: dashboard.generatedAt,
      catalog: dashboard.catalog,
      users: dashboard.users,
      analytics: dashboard.analytics,
      top: dashboard.top,
    },
  };
  mkdirSync(outPath.replace(/\/[^/]+$/, ""), { recursive: true });
  writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(`Wrote ${outPath}`);
  console.log(
    `Play clicks 7d: ${dashboard.analytics.playClicks7d} | impressions 7d: ${dashboard.analytics.cardImpressions7d} | listings: ${dashboard.catalog.listings}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});