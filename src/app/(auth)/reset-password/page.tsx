import type { Metadata } from "next";
import { RESET_TOKEN_PARAM } from "@/features/auth/constants";
import { ResetPasswordPage } from "@/features/auth/reset-password-page";

export const metadata: Metadata = {
  title: "Choose a new password · Make My Marriage",
  robots: { index: false, follow: false },
  // Keep the reset token out of Referer headers sent to other sites.
  referrer: "no-referrer",
};

export default async function ResetPassword({
  searchParams,
}: PageProps<"/reset-password">) {
  const token = (await searchParams)[RESET_TOKEN_PARAM];
  return <ResetPasswordPage token={typeof token === "string" ? token : null} />;
}
