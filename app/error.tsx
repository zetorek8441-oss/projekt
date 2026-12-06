"use client";

import { ErrorState } from "@/components/fleet/primitives";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return <ErrorState message={error.message || "Wystąpił nieoczekiwany błąd."} onRetry={reset} />;
}
