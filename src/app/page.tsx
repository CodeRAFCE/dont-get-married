import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/landing-page";

export const metadata: Metadata = {
  title: "Make My Marriage",
  description:
    "One shared space for Indian families to plan ceremonies, invite guests and keep wedding memories.",
};

export default function Home() {
  return <LandingPage />;
}
