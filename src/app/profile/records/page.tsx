import type { Metadata } from "next";
import { HealthRecordsView } from "@/features/health-records/health-records-view";

export const metadata: Metadata = {
  title: "Health Records",
  description: "Store lab values, clinician medications, appointments, and visit questions locally.",
  alternates: { canonical: "/profile/records" },
};

export default function HealthRecordsPage() {
  return <HealthRecordsView />;
}
