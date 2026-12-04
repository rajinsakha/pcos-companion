import dynamic from "next/dynamic";
import { LoadingState } from "@/components/ui/states";

const InsightsView = dynamic(
  () => import("@/features/insights/insights-view").then((m) => m.InsightsView),
  {
    loading: () => <LoadingState label="Preparing your personal patterns..." />,
  }
);

export default function InsightsPage() {
  return <InsightsView />;
}
