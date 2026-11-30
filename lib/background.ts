import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Lets `work` finish after the reply is sent, or after the customer closed the page: a Worker is
 * otherwise stopped at that point. Outside Cloudflare (local dev) the work simply runs on.
 */
export function finishInBackground(work: Promise<unknown>) {
  const done = work.catch((error) => console.error("Background work failed", error));
  try {
    getCloudflareContext().ctx.waitUntil(done);
  } catch {
    // Not on Cloudflare.
  }
}
