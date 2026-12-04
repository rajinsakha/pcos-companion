import type { Metadata } from "next";
import { ActivityTrackerView } from "@/features/lifestyle/activity-tracker-view";

export const metadata: Metadata = {
  title: "Movement",
  description: "Log enjoyable daily movement and how your body felt without streak pressure.",
  alternates: { canonical: "/log/activity" },
};

export default function ActivityPage() {
  return <ActivityTrackerView />;
}
