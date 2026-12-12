/**
 * Normalize Node HTTP `req.url` to a pathname for internal routing.
 * Devvit may send a path-only or absolute webbit URL.
 */
export function requestPath(rawUrl) {
  const raw = String(rawUrl ?? "").trim();
  if (!raw) return "";
  if (raw.startsWith("/")) return raw.split("?")[0] || "";
  try {
    const parsed = new URL(raw);
    return parsed.pathname || "";
  } catch {
    return raw.split("?")[0] || "";
  }
}