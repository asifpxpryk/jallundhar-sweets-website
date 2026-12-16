// The site version shown next to Logout in the admin, worked out once when the site is built.
//
// It is "<major>.<minor>.<commits>": major and minor come from package.json, and the last number is
// how many commits master has. Every merged PR adds one commit, so every update counts up by itself
// and nobody bumps it by hand. SITE_VERSION, if set, still wins.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/** "1.0.1" + 185 commits -> "1.0.185". Without a commit count the package.json version is used as is. */
export function versionFrom(packageVersion, commitCount) {
  const [major = "0", minor = "0"] = String(packageVersion || "0.0.0").trim().split(".");
  if (!Number.isInteger(commitCount) || commitCount <= 0) return String(packageVersion || "0.0.0").trim();
  return `${major}.${minor}.${commitCount}`;
}

function git(repo, args) {
  try {
    return execFileSync("git", args, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

/** Reads package.json and git in the repo at build time. A shallow clone can't count commits, so it gives none. */
export function buildVersion(repo) {
  let pkg = "0.0.0";
  try {
    pkg = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8")).version || pkg;
  } catch {}
  const fromEnv = process.env.SITE_VERSION?.trim();
  const commit = (process.env.GITHUB_SHA || process.env.VERCEL_GIT_COMMIT_SHA || git(repo, ["rev-parse", "HEAD"])).slice(0, 7);
  const shallow = git(repo, ["rev-parse", "--is-shallow-repository"]) !== "false";
  const count = shallow ? 0 : Number(git(repo, ["rev-list", "--count", "HEAD"]));
  return { version: fromEnv || versionFrom(pkg, count), packageVersion: pkg, commit: commit || "" };
}
