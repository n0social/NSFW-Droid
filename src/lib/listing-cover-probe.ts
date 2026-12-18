import { siteUrl } from "@/lib/site";

export const CATALOG_FETCH_USER_AGENT =
  "NSFW-Droid-Catalog/0.1 (link catalog; +https://github.com/n0social/NSFW-Droid)";

const DEFAULT_REFERER = () => siteUrl.replace(/\/$/, "") + "/";

export type ProbeCoverOptions = {
  referer?: string;
  timeoutMs?: number;
};

/** True when the cover URL responds with a successful image fetch (catalog-style referer). */
export async function probeCoverImageUrl(
  url: string,
  options?: ProbeCoverOptions,
): Promise<boolean> {
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith("/")) {
    return true;
  }

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return false;
  }

  const timeoutMs = options?.timeoutMs ?? 12_000;
  const headers: Record<string, string> = {
    "User-Agent": CATALOG_FETCH_USER_AGENT,
    Referer: options?.referer?.trim() || DEFAULT_REFERER(),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let res = await fetch(trimmed, {
      method: "HEAD",
      headers,
      redirect: "follow",
      signal: controller.signal,
    });
    if (res.status === 405 || res.status === 501) {
      res = await fetch(trimmed, {
        method: "GET",
        headers,
        redirect: "follow",
        signal: controller.signal,
      });
    }
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}