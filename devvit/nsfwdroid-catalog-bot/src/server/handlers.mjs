import { reddit } from "@devvit/reddit";
import { redis } from "@devvit/redis";
import { scheduler } from "@devvit/scheduler";
import { settings } from "@devvit/settings";
import { context } from "@devvit/server";
import {
  DEFAULT_MAX_DEDUPE,
  DEFAULT_MAX_POSTS_PER_RUN,
  applyPostedEntry,
  chooseEntriesToPost,
  hashText,
  normalizeEntries,
  parseState,
  serializeState,
} from "../core/bot-core.mjs";
import { renderCatalogPost } from "../core/catalog-post-render.mjs";
import { requestPath } from "../core/request-path.mjs";
import {
  buildPollingCron,
  clamp,
  normalizeString,
  parsePositiveInt,
  resolveTargetSubreddit,
} from "../core/schedule.mjs";

export const JOB_NAME = "poll-catalog-feed";
const DEFAULT_FEED_URL = "https://www.nsfwdroid.com/api/feeds/reddit-catalog?limit=50";

export async function runPollJob() {
  const feedUrl = normalizeString(await settings.get("feedUrl")) || DEFAULT_FEED_URL;
  const targetSubreddit = resolveTargetSubreddit(
    await settings.get("targetSubreddit"),
    context.subredditName,
  );
  const maxPostsPerRun = parsePositiveInt(await settings.get("maxPostsPerRun"), DEFAULT_MAX_POSTS_PER_RUN);
  const maxDedupeTrack = parsePositiveInt(await settings.get("maxDedupeTrack"), DEFAULT_MAX_DEDUPE);
  const titleSuffix = normalizeString(await settings.get("titleSuffix")) || "· NSFW Droid";
  const siteUrl = normalizeString(await settings.get("siteUrl")) || undefined;
  const siteMotto = normalizeString(await settings.get("siteMotto")) || undefined;
  const catalogCtaTemplate = normalizeString(await settings.get("catalogCtaTemplate")) || undefined;

  console.log(
    `[${JOB_NAME}] run started target=${targetSubreddit || "(empty)"} installSub=${context.subredditName || "(none)"} feedUrl=${feedUrl} maxPostsPerRun=${maxPostsPerRun}`,
  );

  if (!targetSubreddit) {
    console.log(`[${JOB_NAME}] Missing targetSubreddit setting. Skipping run.`);
    return;
  }

  const stateKey = buildStateKey(feedUrl, targetSubreddit);
  const rawState = await redis.get(stateKey);
  let state = parseState(rawState || "");

  const response = await fetch(feedUrl);
  if (!response.ok) {
    throw new Error(`Catalog feed request failed with status ${response.status}`);
  }

  const json = await response.json();
  const entries = normalizeEntries(json?.items);
  console.log(`[${JOB_NAME}] Feed entries=${entries.length}`);

  const selected = chooseEntriesToPost({
    entries,
    checkpoint: state.checkpoint,
    dedupe: state.dedupe,
    maxPostsPerRun,
  });
  console.log(`[${JOB_NAME}] Selected entries=${selected.length}`);
  if (selected.length === 0) {
    console.log(
      `[${JOB_NAME}] Nothing to post checkpoint=${state.checkpoint?.fingerprint ?? "none"} dedupe=${state.dedupe.length}`,
    );
    return;
  }

  for (const item of selected) {
    const rendered = renderCatalogPost(item.entry, {
      titleSuffix,
      siteUrl,
      siteMotto,
      catalogCtaTemplate,
    });
    let post;
    try {
      post = await reddit.submitPost({
        subredditName: targetSubreddit,
        title: rendered.title,
        url: rendered.url,
        nsfw: true,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[${JOB_NAME}] submitPost failed fingerprint=${item.fingerprint}: ${message}`);
      throw err;
    }
    console.log(`[${JOB_NAME}] submitPost ok id=${post.id} fingerprint=${item.fingerprint}`);

    if (rendered.commentText?.trim()) {
      try {
        await reddit.submitComment({
          id: post.id,
          text: rendered.commentText,
          runAs: "APP",
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(
          `[${JOB_NAME}] submitComment failed postId=${post.id} (post kept): ${message}`,
        );
      }
    }

    state = applyPostedEntry(state, item, maxDedupeTrack);
    await redis.set(stateKey, serializeState(state, maxDedupeTrack));
    console.log(`[${JOB_NAME}] Posted fingerprint=${item.fingerprint}`);
  }
}

export async function schedulePollingJob() {
  const pollMinutes = clamp(parsePositiveInt(await settings.get("pollMinutes"), 120), 15, 360);
  const cron = buildPollingCron(pollMinutes);

  try {
    const existing = await scheduler.listJobs();
    const ours = existing.filter((job) => job.name === JOB_NAME);
    await Promise.all(ours.map((job) => scheduler.cancelJob(job.id)));
    if (ours.length) {
      console.log(`[${JOB_NAME}] Cancelled ${ours.length} prior scheduled job(s)`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[${JOB_NAME}] listJobs/cancelJob warning: ${message}`);
  }

  console.log(`[${JOB_NAME}] Scheduling with cron=${cron} (pollMinutes=${pollMinutes})`);
  const cronId = await scheduler.runJob({ name: JOB_NAME, cron });
  console.log(`[${JOB_NAME}] Cron job id=${cronId}`);

  const warmupAt = new Date(Date.now() + 20_000);
  const warmupId = await scheduler.runJob({ name: JOB_NAME, runAt: warmupAt });
  console.log(`[${JOB_NAME}] Scheduled warm-up run at ${warmupAt.toISOString()} id=${warmupId}`);
}

export async function onAppInstallOrUpgrade() {
  await schedulePollingJob();
  try {
    await runPollJob();
  } catch (err) {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`[${JOB_NAME}] Immediate poll after install/upgrade failed: ${message}`);
  }
}

function buildStateKey(feedUrl, subreddit) {
  return `catalog:state:${subreddit}:${hashText(feedUrl).slice(0, 16)}`;
}

export async function serverOnRequest(req, rsp) {
  try {
    await routeRequest(req, rsp);
  } catch (err) {
    const message = err instanceof Error ? err.stack ?? err.message : String(err);
    console.error(`server error; ${message}`);
    writeJson(rsp, 500, { status: "error", message: err instanceof Error ? err.message : String(err) });
  }
}

async function routeRequest(req, rsp) {
  const path = requestPath(req.url);

  switch (path) {
    case "/internal/scheduler/poll-catalog-feed":
      await runPollJob();
      return writeJson(rsp, 200, { status: "ok" });
    case "/internal/on-app-install":
    case "/internal/on-app-upgrade":
      await onAppInstallOrUpgrade();
      return writeJson(rsp, 200, { status: "ok" });
    default:
      return writeJson(rsp, 404, { status: "error", message: `not found: ${path}` });
  }
}

function writeJson(rsp, status, json) {
  const body = JSON.stringify(json);
  rsp.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
  });
  rsp.end(body);
}