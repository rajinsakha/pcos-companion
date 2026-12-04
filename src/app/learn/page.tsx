import type { Metadata } from "next";
import { LearnView } from "@/features/learn/learn-view";

export const metadata: Metadata = {
  title: "Learn & Guides",
  description:
    "Curated, evidence-based PCOS articles, nutrition guides, and videos—plus personal bookmarks saved privately on your device.",
  alternates: { canonical: "/learn" },
};

export default function LearnPage() {
  return <LearnView />;
}
