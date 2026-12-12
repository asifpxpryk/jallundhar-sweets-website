/**
 * The search box's product list (/api/catalog, /api/menu) is answered from its last saved copy while a
 * fresh one is built in the background (custom-worker.js). If that background build never lands (it is
 * cut off, or fails), the old copy was served for good: search kept showing stock and prices from before
 * a POS change. A copy that has been out of date for longer than this is rebuilt while the visitor waits.
 */
export const STALE_COPY_LIMIT_S = 300;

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
