// Puts a finished build (npm run cf:build) live on Cloudflare: npm run cf:deploy
//
// "opennextjs-cloudflare deploy" uploads ~7,000 page-cache files through the Cloudflare API, hits its
// rate limit and hangs. This sends them through a temporary worker with the bucket bound to it
// (scripts/cf-cache-uploader-worker.js), removes that worker, and only then deploys the site.
// With --list it only writes the upload list to the given file.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = path.join(repo, ".open-next", "cache");
const NAME = "jallundhar-cache-uploader";
const BUCKET = "jallundhar-next-cache";
const SITE = "https://www.jallundharmain.com";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const wranglerBin = path.join(repo, "node_modules", "wrangler", "bin", "wrangler.js");
const wrangler = (args, options = {}) =>
  execFileSync(process.execPath, [wranglerBin, ...args], { cwd: repo, encoding: "utf8", ...options });

/** The R2 key OpenNext reads each cache file from (computeCacheKey in @opennextjs/cloudflare). */
function cacheList() {
  return fs
    .readdirSync(cacheDir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const file = path.join(f.parentPath, f.name);
      const parts = path.relative(cacheDir, file).split(path.sep);
      const isFetch = parts[0] === "__fetch";
      if (isFetch) parts.shift();
      const build = parts.shift();
      const key = `/${parts.join("/")}`;
      const hash = crypto.createHash("sha256").update(isFetch ? key : key.replace(/\.cache$/, "")).digest("hex");
      return { key: `incremental-cache/${build}/${hash}.${isFetch ? "fetch" : "cache"}`, file };
    });
}

const list = cacheList();
if (!list.length) throw new Error("No cache files in .open-next/cache; run npm run cf:build first");
if (process.argv[2] === "--list") {
  fs.writeFileSync(process.argv[3], JSON.stringify(list));
  process.exit(0);
}
const build = fs.readFileSync(path.join(repo, ".open-next", "assets", "BUILD_ID"), "utf8").trim();
console.log(`Build ${build}: ${list.length} cache files`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cache-uploader-"));
let uploaderDeployed = false;
try {
  fs.copyFileSync(path.join(repo, "scripts", "cf-cache-uploader-worker.js"), path.join(dir, "worker.js"));
  fs.writeFileSync(
    path.join(dir, "wrangler.jsonc"),
    JSON.stringify({
      name: NAME,
      main: "worker.js",
      compatibility_date: "2026-11-01",
      workers_dev: true,
      r2_buckets: [{ binding: "B", bucket_name: BUCKET }],
    })
  );
  const token = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(path.join(dir, "token"), token);
  fs.writeFileSync(path.join(dir, "list.json"), JSON.stringify(list));

  const out = wrangler(["deploy"], { cwd: dir });
  uploaderDeployed = true;
  const url = out.match(/https:\/\/\S+\.workers\.dev/)?.[0];
  if (!url) throw new Error("Could not find the temporary worker's address in the wrangler output");
  wrangler(["secret", "put", "TOKEN"], { cwd: dir, input: token, stdio: ["pipe", "pipe", "inherit"] });

  // A new worker's address and secret take a minute or two to work everywhere.
  for (let attempt = 1; ; attempt++) {
    const ready = await fetch(url, { headers: { "x-token": token } }).then((r) => r.ok, () => false);
    if (ready) break;
    if (attempt >= 60) throw new Error("The temporary worker did not answer within 5 minutes");
    await sleep(5000);
  }
  for (let attempt = 1; ; attempt++) {
    try {
      execFileSync(
        process.execPath,
        [path.join(repo, "scripts", "cf-cache-upload.mjs"), path.join(dir, "list.json"), path.join(dir, "token"), url],
        { stdio: "inherit", timeout: 20 * 60_000 }
      );
      break;
    } catch (error) {
      if (attempt >= 3) throw error;
      console.log("Upload stopped; starting it again.");
      await sleep(30_000);
    }
  }
} finally {
  if (uploaderDeployed) {
    try {
      wrangler(["delete", "--name", NAME, "--force"], { cwd: dir });
      console.log("Temporary worker removed.");
    } catch {
      console.log(`Could not remove the temporary worker; run: npx wrangler delete --name ${NAME} --force`);
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
}

wrangler(["deploy"], { stdio: "inherit", env: { ...process.env, OPEN_NEXT_DEPLOY: "true" } });

// cf-cache-cleanup.mjs keeps only the build the site reports, so wait until that is this one.
for (let attempt = 1; ; attempt++) {
  const live = await fetch(`${SITE}/BUILD_ID`, { cache: "no-store" }).then((r) => r.text(), () => "");
  if (live.trim() === build) break;
  if (attempt >= 30) throw new Error(`Deployed, but ${SITE} still reports another build`);
  await sleep(5000);
}
console.log(`Live: ${build}`);
