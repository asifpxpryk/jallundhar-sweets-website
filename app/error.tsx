"use client";

import ErrorRecovery from "@/components/ErrorRecovery";

// A page that fails in the browser shows this inside the normal header and footer.
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorRecovery error={error} reset={reset} />;
}
