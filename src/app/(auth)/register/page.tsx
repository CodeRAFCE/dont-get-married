import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GOOGLE_RESULT_PARAM } from "@/features/auth/constants";
import { parseGoogleResult } from "@/features/auth/copy";
import { getCurrentSession } from "@/features/auth/services/session";
import { RegisterPage } from "@/features/auth/register-page";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Create your account · Make My Marriage",
  description:
    "Create a Make My Marriage account to plan your wedding with your family.",
};

export default async function Register({
  searchParams,
}: PageProps<"/register">) {
  // Signed-in organizers have nothing to do here.
  if (await getCurrentSession()) redirect(ROUTES.onboarding);
  const params = await searchParams;
  return (
    <RegisterPage
      googleResult={parseGoogleResult(params[GOOGLE_RESULT_PARAM])}
    />
  );
}
