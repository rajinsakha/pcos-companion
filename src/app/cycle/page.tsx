import type { Metadata } from "next";
import { CycleTrackerView } from "@/features/cycle/cycle-tracker-view";

export const metadata: Metadata = {
  title: "Cycle",
  description: "Track irregular menstrual cycles, bleeding logs, and personal cycle estimates privately.",
};

export default function CyclePage() {
  return <CycleTrackerView />;
}
