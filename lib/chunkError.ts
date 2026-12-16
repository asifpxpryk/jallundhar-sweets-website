/**
 * Recovery when the page's own JS files can't be loaded, which happens when a page from an older
 * deploy is still open after a new deploy (that build's files are gone). The real fix is that the
 * browser no longer keeps such pages (lib/browserCache.ts, public/sw.js); this is the safety net.
 */

/** How long after an automatic reload another one is not tried, so a real fault can't loop. */
export const RELOAD_GUARD_MS = 60_000;
export const RELOAD_KEY = "jallundhar-error-reload-at";

const CHUNK_MESSAGE =
  /Loading (CSS )?chunk \S+ failed|ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i;

/** True when the error says one of the site's JS or CSS files couldn't be loaded. */
export function isChunkLoadError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "ChunkLoadError") return true;
  return typeof message === "string" && CHUNK_MESSAGE.test(message);
}

/** True when an automatic reload may be tried now, given when the last one was (ms, or null). */
export function mayReload(lastReloadAt: number | null, now: number): boolean {
  if (lastReloadAt === null || !Number.isFinite(lastReloadAt)) return true;
  return now - lastReloadAt > RELOAD_GUARD_MS || now < lastReloadAt;
}
