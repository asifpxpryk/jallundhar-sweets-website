"use client";

import ErrorRecovery from "@/components/ErrorRecovery";

// When the layout itself fails, this replaces the whole page, so it brings its own <html> and <body>.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <ErrorRecovery error={error} />
      </body>
    </html>
  );
}
