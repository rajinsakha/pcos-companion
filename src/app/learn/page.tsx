import type { Metadata } from "next";
import { LearnView } from "@/features/learn/learn-view";

export const metadata: Metadata = {
  title: "PCOS Plan & Guides",
  description:
    "7-day PCOS meal plan (Nepali & everyday options), gentle home workout plan with period-day swaps, and curated evidence-based guides.",
  alternates: { canonical: "/learn" },
};

export default function LearnPage() {
  return <LearnView />;
}
