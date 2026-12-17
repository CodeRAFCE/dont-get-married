"use client";

import { DashboardError } from "@/features/dashboard/components/dashboard-error";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : undefined;
  return <DashboardError digest={digest} onRetry={retry} />;
}
