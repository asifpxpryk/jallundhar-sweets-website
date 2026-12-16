/**
 * What the browser is told about keeping a page, RSC payload or JSON list.
 *
 * Next and the fast path in custom-worker.js mark cached pages `s-maxage=N, stale-while-revalidate=M`.
 * That suits Cloudflare's cache, but a browser has no max-age to go by and Chrome then reuses its own
 * copy for the whole stale-while-revalidate window (30 days) without asking the server. After a
 * deploy such a copy still points at the old build's JS files, which are gone (404), so opening it
 * ends in "Application error: a client-side exception has occurred".
 *
 * So the browser is told to check with the server every time (`no-cache`). Cloudflare's copies are
 * made before this runs and keep the original header, so the site stays just as fast.
 */
export const BROWSER_CHECKS_EVERY_TIME = "no-cache";

/**
 * The cache-control header to send the browser in place of `cacheControl`, or null to leave it as it is.
 * Only shared-cache headers without a max-age of their own change; private, no-store and headers that
 * already set max-age (photos, build files, 404s) are left alone.
 */
export function browserCacheControl(cacheControl: string | null): string | null {
  if (!cacheControl) return null;
  const directives = cacheControl
    .toLowerCase()
    .split(",")
    .map((part) => part.trim().split("=")[0].trim());
  if (directives.includes("max-age") || directives.includes("no-store") || directives.includes("no-cache")) {
    return null;
  }
  if (directives.includes("private")) return null;
  if (!directives.includes("s-maxage") && !directives.includes("stale-while-revalidate")) return null;
  return BROWSER_CHECKS_EVERY_TIME;
}
