import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageSession } from "@/features/auth/services/require-page-session";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { loadDashboard } from "@/features/dashboard/services/load-dashboard";
import { NoAccessPage } from "@/features/workspace/no-access/no-access-page";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Dashboard · Make My Marriage",
  robots: { index: false },
};

export default async function Dashboard() {
  const session = await requirePageSession(ROUTES.dashboard);
  const result = await loadDashboard(session);
  if (result.status === "no-wedding") redirect(ROUTES.onboarding);
  if (result.status === "revoked") return <NoAccessPage />;
  return <DashboardPage view={result.view} />;
}
