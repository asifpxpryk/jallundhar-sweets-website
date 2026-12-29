/**
 * The search box's product list (/api/catalog, /api/menu) is answered from its last saved copy while a
 * fresh one is built in the background (custom-worker.js). If that background build never lands (it is
 * cut off, or fails), the old copy was served for good: search kept showing stock and prices from before
 * a POS change. A copy that has been out of date for longer than this is rebuilt while the visitor waits.
 */
export const STALE_COPY_LIMIT_S = 300;

/**
 * The sitemap is answered from its last saved copy however old that is, and never rebuilt while a visitor
 * waits: a rebuild that runs out of the Worker's limits ends the whole request, so there would be no
 * chance to fall back to the old copy, and Google would get an error. A product added a moment ago can
 * wait for the background build.
 */
const LAST_COPY_ALWAYS = /^\/sitemap\.xml$/;
/**
 * The Google Shopping list carries prices and stock, and Google reads it about once a day: an old copy
 * would show it yesterday's prices, so like the search lists it is rebuilt first when it is out of date for
 * longer than the limit above, and the old copy is the answer when that rebuild fails.
 */
const LAST_COPY_FOR_A_WHILE = /^\/(api\/(catalog|menu)|merchant-feed\.xml)$/;

/** Files and lists (not pages) that custom-worker.js may answer from their last saved copy. */
export function answersFromLastCopy(pathname: string): boolean {
  return LAST_COPY_ALWAYS.test(pathname) || LAST_COPY_FOR_A_WHILE.test(pathname);
}

/** Those of them that are rebuilt while the visitor waits once the copy is older than the limit above. */
export function rebuildsWhenTooOld(pathname: string): boolean {
  return LAST_COPY_FOR_A_WHILE.test(pathname);
}

/**
 * When a saved copy went out of date, in ms since the epoch, or null when it hasn't:
 * the first revalidation of one of its tags after it was written, or its revalidate time running out.
 */
export function staleSince(
  writtenAt: number,
  revalidateS: number | false,
  firstTagRevalidation: number | null,
  maxAgeS: number,
  now: number
): number | null {
  const expires = revalidateS === false ? null : writtenAt + Math.min(revalidateS, maxAgeS) * 1000;
  const candidates = [expires, firstTagRevalidation].filter(
    (t): t is number => typeof t === "number" && t > writtenAt && t <= now
  );
  return candidates.length ? Math.min(...candidates) : null;
}

/** True when a stale copy has been out of date too long to hand out again. */
export function tooStaleToServe(since: number | null, now: number, limitS = STALE_COPY_LIMIT_S): boolean {
  return since !== null && now - since > limitS * 1000;
}
