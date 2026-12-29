import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { rebuildSlot, TURN_EXPIRES_MS, TURN_POLL_MS, TURN_WAIT_MS } from "./rebuildSlot";

/** A clock that only moves when told to; everything due by then runs in order. */
function fakeClock() {
  let time = 0;
  let due: { at: number; wake: () => void }[] = [];
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  return {
    now: () => time,
    sleep: (ms: number) => new Promise<void>((wake) => due.push({ at: time + ms, wake })),
    async pass(ms: number) {
      const end = time + ms;
      await settle();
      for (;;) {
        const next = due.filter((d) => d.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        due = due.filter((d) => d !== next);
        time = next.at;
        next.wake();
        await settle();
      }
      time = end;
    },
  };
}

test("pages asked for together are built one after another, and all of them that fit", async () => {
  const clock = fakeClock();
  const run = rebuildSlot(clock);
  let now = 0;
  let most = 0;
  let built = 0;
  const build = async () => {
    most = Math.max(most, ++now);
    await clock.sleep(2000);
    now -= 1;
    built += 1;
  };
  const asked = Array.from({ length: 5 }, () => run(build));
  await clock.pass(30_000);
  assert.deepEqual(await Promise.all(asked), [true, true, true, true, true]);
  assert.equal(most, 1);
  assert.equal(built, 5);
});

test("the visitor's answer goes first, then the build starts", async () => {
  const clock = fakeClock();
  let started = false;
  const done = rebuildSlot(clock)(async () => {
    started = true;
  });
  await clock.pass(TURN_POLL_MS - 1);
  assert.equal(started, false);
  await clock.pass(1);
  assert.equal(started, true);
  assert.equal(await done, true);
});

test("a build that gets no turn in time is dropped, and the next visit gets one", async () => {
  const clock = fakeClock();
  const run = rebuildSlot(clock);
  const slow = run(() => clock.sleep(TURN_WAIT_MS + 5000));
  await clock.pass(TURN_POLL_MS);
  const waiting = run(async () => assert.fail("should not run"));
  await clock.pass(TURN_WAIT_MS + 1000);
  assert.equal(await waiting, false);
  await clock.pass(10_000);
  assert.equal(await slow, true);
  const again = run(async () => {});
  await clock.pass(1000);
  assert.equal(await again, true);
});

test("a build that fails gives its turn back, one that is cut off loses it after a while", async () => {
  const clock = fakeClock();
  const run = rebuildSlot(clock);
  const failed = run(async () => {
    throw new Error("no database");
  });
  failed.catch(() => {});
  await clock.pass(1000);
  await assert.rejects(failed, /no database/);
  void run(() => new Promise(() => {}));
  await clock.pass(TURN_EXPIRES_MS + 1000);
  let ran = false;
  void run(async () => {
    ran = true;
  });
  await clock.pass(1000);
  assert.equal(ran, true);
});

test("custom-worker.js starts no background build outside the slot", () => {
  const source = readFileSync(new URL("../custom-worker.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /waitUntil\(\s*openNext/);
  assert.equal(source.match(/oneAtATime\(\(\) =>/g)?.length, 2);
});
