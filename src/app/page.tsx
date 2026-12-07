import type { Metadata } from "next";
import { getCurrentSession } from "@/features/auth/services/session";
import { LandingPage } from "@/features/landing/landing-page";

export const metadata: Metadata = {
  title: "Make My Marriage",
  description:
    "One shared space for Indian families to plan ceremonies, invite guests and keep wedding memories.",
};

export default async function Home() {
  const session = await getCurrentSession();
  return <LandingPage account={session ? "signed-in" : "signed-out"} />;
}
