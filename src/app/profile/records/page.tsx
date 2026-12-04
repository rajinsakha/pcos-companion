import type { Metadata } from "next";
import { HealthRecordsView } from "@/features/health-records/health-records-view";

export const metadata: Metadata = {
  title: "Health Records",
  description: "Store lab values, clinician medications, appointments, and visit questions locally.",
};

export default function HealthRecordsPage() {
  return <HealthRecordsView />;
}
