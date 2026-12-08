import type { Metadata } from "next";
import { RESET_TOKEN_PARAM } from "@/features/auth/constants";
import { VerifyEmailPage } from "@/features/auth/verify-email-page";

export const metadata: Metadata = {
  title: "Verify your email · Make My Marriage",
  robots: { index: false, follow: false },
  // Keep the verification token out of Referer headers sent to other sites.
  referrer: "no-referrer",
};

export default async function VerifyEmail({
  searchParams,
}: PageProps<"/verify-email">) {
  const token = (await searchParams)[RESET_TOKEN_PARAM];
  return <VerifyEmailPage token={typeof token === "string" ? token : null} />;
}
