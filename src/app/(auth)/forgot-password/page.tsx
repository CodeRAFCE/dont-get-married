import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/features/auth/forgot-password-page";

export const metadata: Metadata = {
  title: "Forgot password · Make My Marriage",
  robots: { index: false },
};

export default function ForgotPassword() {
  return <ForgotPasswordPage />;
}
