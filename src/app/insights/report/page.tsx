import type { Metadata } from "next";
import { ReportBuilderView } from "@/features/reports/report-builder-view";

export const metadata: Metadata = {
  title: "Doctor Visit Report",
  description: "Generate a concise, factual PDF health summary locally on your device for care visits.",
  alternates: { canonical: "/insights/report" },
};

export default function DoctorVisitReportPage() {
  return <ReportBuilderView />;
}
