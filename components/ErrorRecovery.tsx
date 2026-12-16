"use client";

import { useEffect, useState } from "react";
import { RELOAD_KEY, isChunkLoadError, mayReload } from "@/lib/chunkError";
import { SITE_WHATSAPP_URL } from "@/lib/site";

function readLastReload(): number | null {
  try {
    const value = sessionStorage.getItem(RELOAD_KEY);
    return value === null ? null : Number(value);
  } catch {
    return null;
  }
}

function markReload(now: number): boolean {
  try {
    sessionStorage.setItem(RELOAD_KEY, String(now));
    return true;
  } catch {
    // Without storage there is no guard against a loop, so don't reload automatically.
    return false;
  }
}

/**
 * Shown in place of Next's bare "Application error" message. When the page's JS files are missing
 * (an older deploy's page), it reloads once by itself; otherwise it offers a reload and a way home.
 * Inline styles, because the site's stylesheet may be the very file that failed to load.
 */
export default function ErrorRecovery({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error(error);
    if (!isChunkLoadError(error)) return;
    const now = Date.now();
    if (mayReload(readLastReload(), now) && markReload(now)) {
      setReloading(true);
      window.location.reload();
    }
  }, [error]);

  const button = {
    display: "inline-block",
    margin: "6px",
    padding: "12px 24px",
    borderRadius: "9999px",
    fontWeight: 600,
    fontSize: "15px",
    cursor: "pointer",
    textDecoration: "none",
  } as const;

  return (
    <main
      style={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
        textAlign: "center",
        background: "#fdf6ec",
        color: "#4a151a",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
    >
      <h1 style={{ fontSize: "24px", margin: "0 0 12px" }}>
        {reloading ? "Loading the latest version…" : "Something went wrong on this page"}
      </h1>
      {!reloading && (
        <>
          <p style={{ margin: "0 0 20px", maxWidth: "28rem", opacity: 0.8 }}>
            Please reload the page. If it keeps happening, you can order on{" "}
            <a href={SITE_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ color: "#7a1f25", fontWeight: 600 }}>
              WhatsApp
            </a>
            .
          </p>
          <div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ ...button, border: "none", background: "#7a1f25", color: "#fff" }}
            >
              Reload page
            </button>
            {reset && (
              <button
                type="button"
                onClick={() => reset()}
                style={{ ...button, border: "1px solid #e8c9c4", background: "#fff", color: "#7a1f25" }}
              >
                Try again
              </button>
            )}
            <a href="/" style={{ ...button, border: "1px solid #e8c9c4", background: "#fff", color: "#7a1f25" }}>
              Go to home
            </a>
          </div>
        </>
      )}
    </main>
  );
}
