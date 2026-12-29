/**
 * Background rebuilds in custom-worker.js, one at a time.
 *
 * A page that is out of date is answered from its last copy while Next builds the fresh one in the same
 * Worker isolate (128 MB, shared by every request it is answering). After a change that drops many pages
 * at once, a crawler opening several of them started as many builds side by side in one isolate, and some
 * visitors got an error instead of a page. So a build waits for the one before it.
 *
 * A build that gets no turn in time is dropped: its page stays out of date, and the next visit asks again.
 */

/** How long a build waits for its turn. Cloudflare stops work 30 s after the answer was sent; a build takes 6-8 s. */
export const TURN_WAIT_MS = 15_000;
/** How often a waiting build looks again. Also the head start the visitor's own answer gets. */
export const TURN_POLL_MS = 250;
/** A build that was cut off never gives its turn back; after this long the turn is free again. */
export const TURN_EXPIRES_MS = 45_000;

type Clock = { now: () => number; sleep: (ms: number) => Promise<unknown> };

const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/** Returns `run(build)`: true once the build has run (its own errors are passed on), false when it got no turn. */
export function rebuildSlot({ now, sleep }: Clock = realClock) {
  let running: { since: number } | null = null;
  // Waiting is done by looking again, not by awaiting the other build: a Worker request may not wait on
  // a promise that belongs to another request.
  return async function run(build: () => Promise<unknown>): Promise<boolean> {
    const asked = now();
    for (;;) {
      await sleep(TURN_POLL_MS);
      if (!running || now() - running.since > TURN_EXPIRES_MS) break;
      if (now() - asked >= TURN_WAIT_MS) return false;
    }
    const turn = { since: now() };
    running = turn;
    try {
      await build();
      return true;
    } finally {
      if (running === turn) running = null;
    }
  };
}
