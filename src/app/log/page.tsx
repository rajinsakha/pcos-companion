import type { Metadata } from "next";
import { DailyCheckInView } from "@/features/lifestyle/daily-checkin-view";

export const metadata: Metadata = {
  title: "Daily Check-in",
  description: "Record daily mood, stress, energy, and notes at your own pace.",
  alternates: { canonical: "/log" },
};

export default function LogPage() {
  return <DailyCheckInView />;
}
