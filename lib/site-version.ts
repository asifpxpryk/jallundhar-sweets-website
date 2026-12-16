/**
 * The version is worked out when the site is built (build-tools/build-version.mjs, passed in by
 * next.config.mjs), because the live Cloudflare worker can't read package.json or git.
 * Ops / admin only — never put this in public chrome.
 */
export function getSiteVersion(): string {
  return process.env.SITE_BUILD_VERSION?.trim() || "0.0.0";
}

export function getSiteVersionPayload() {
  return {
    version: getSiteVersion(),
    packageVersion: process.env.SITE_PACKAGE_VERSION ?? null,
    commit: process.env.SITE_BUILD_COMMIT || null,
    env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? null,
  };
}
