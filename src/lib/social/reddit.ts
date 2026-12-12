import { formatRedditLinkPost, type SocialPostPayload } from "@/lib/social/compose";
import { redditHomeSubreddit, redditUserAgent } from "@/lib/social/config";
import { appendSocialLog } from "@/lib/social/log";

const TOKEN_URL = "https://www.reddit.com/api/v1/access_token";
const API_BASE = "https://oauth.reddit.com";

type TokenCache = { accessToken: string; expiresAtMs: number };
let tokenCache: TokenCache | null = null;

function clientId(): string {
  const v = process.env.REDDIT_CLIENT_ID?.trim();
  if (!v) throw new Error("REDDIT_CLIENT_ID is not set");
  return v;
}

function clientSecret(): string {
  const v = process.env.REDDIT_CLIENT_SECRET?.trim();
  if (!v) throw new Error("REDDIT_CLIENT_SECRET is not set");
  return v;
}

function refreshToken(): string {
  const v = process.env.REDDIT_REFRESH_TOKEN?.trim();
  if (!v) throw new Error("REDDIT_REFRESH_TOKEN is not set");
  return v;
}

async function accessToken(): Promise<string> {
  const now = Date.now();
  if (tokenCache && tokenCache.expiresAtMs > now + 60_000) {
    return tokenCache.accessToken;
  }
  const basic = Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken(),
  });
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": redditUserAgent(),
    },
    body,
  });
  const json = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
  };
  if (!res.ok || !json.access_token) {
    throw new Error(`reddit_token_${res.status}:${json.error ?? res.statusText}`);
  }
  const expiresIn = Number(json.expires_in ?? 3600);
  tokenCache = {
    accessToken: json.access_token,
    expiresAtMs: now + expiresIn * 1000,
  };
  return tokenCache.accessToken;
}

async function redditApi(path: string, init?: RequestInit): Promise<Response> {
  const token = await accessToken();
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "User-Agent": redditUserAgent(),
      ...(init?.headers ?? {}),
    },
  });
}

export async function submitRedditLinkPost(
  payload: SocialPostPayload,
  options: { subreddit: string; dryRun?: boolean },
): Promise<{ id: string; url: string }> {
  const sr = options.subreddit.trim().replace(/^r\//i, "");
  if (!sr) throw new Error("reddit_missing_subreddit");

  const { title, url } = formatRedditLinkPost(payload);

  if (options.dryRun) {
    appendSocialLog({
      event: "reddit_dry_run",
      subreddit: sr,
      title,
      url,
    });
    return { id: "dry-run", url };
  }

  const form = new URLSearchParams({
    kind: "link",
    sr,
    title,
    url,
    resubmit: "true",
    sendreplies: "true",
  });

  const res = await redditApi("/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });

  const json = (await res.json()) as {
    json?: {
      errors?: unknown[];
      data?: { id?: string; url?: string };
    };
  };

  if (!res.ok) {
    throw new Error(`reddit_submit_${res.status}:${JSON.stringify(json)}`);
  }
  const errors = json.json?.errors;
  if (errors?.length) {
    throw new Error(`reddit_submit_rejected:${JSON.stringify(errors)}`);
  }
  const id = json.json?.data?.id;
  const postUrl = json.json?.data?.url;
  if (!id) throw new Error("reddit_submit_missing_id");

  appendSocialLog({
    event: "reddit_posted",
    subreddit: sr,
    id,
    url: postUrl ?? url,
  });
  return { id, url: postUrl ?? url };
}

/** Resolve subreddit for an outbox row (`post_target` empty → home). */
export function resolveRedditSubreddit(postTarget: string): string {
  const t = postTarget.trim().replace(/^r\//i, "");
  if (t) return t;
  return redditHomeSubreddit();
}