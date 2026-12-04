import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { LoadingState } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Insights",
  description: "Explore personal patterns across cycles, pain, symptoms, and sleep.",
  alternates: { canonical: "/insights" },
};

const InsightsView = dynamic(
  () => import("@/features/insights/insights-view").then((m) => m.InsightsView),
  {
    loading: () => <LoadingState label="Preparing your personal patterns..." />,
  }
);

export default function InsightsPage() {
  return <InsightsView />;
}
