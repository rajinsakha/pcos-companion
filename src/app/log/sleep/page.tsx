import type { Metadata } from "next";
import { SleepTrackerView } from "@/features/lifestyle/sleep-tracker-view";

export const metadata: Metadata = {
  title: "Sleep",
  description: "Track sleep duration and rest quality alongside your cycle and energy.",
  alternates: { canonical: "/log/sleep" },
};

export default function SleepPage() {
  return <SleepTrackerView />;
}
