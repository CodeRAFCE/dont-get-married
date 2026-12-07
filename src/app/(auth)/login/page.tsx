import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  GOOGLE_RESULT_PARAM,
  NEXT_PARAM,
  NOTICE_PARAM,
} from "@/features/auth/constants";
import { parseGoogleResult } from "@/features/auth/copy";
import { parseLoginNotice, returnPathFrom } from "@/features/auth/format";
import { LoginPage } from "@/features/auth/login-page";
import { getCurrentSession } from "@/features/auth/services/session";
import { ROUTES } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Log in · Make My Marriage",
  description: "Log in to your Make My Marriage wedding workspace.",
};

export default async function Login({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const returnPath = returnPathFrom(params[NEXT_PARAM]);
  // Signed-in organizers have nothing to do here.
  if (await getCurrentSession()) redirect(returnPath ?? ROUTES.onboarding);

  return (
    <LoginPage
      googleResult={parseGoogleResult(params[GOOGLE_RESULT_PARAM])}
      notice={parseLoginNotice(params[NOTICE_PARAM])}
      returnPath={returnPath}
    />
  );
}
