import type { Metadata } from "next";
import { SymptomTrackerView } from "@/features/symptoms/symptom-tracker-view";

export const metadata: Metadata = {
  title: "Symptoms",
  description: "Log PCOS and menstrual symptoms with severity levels and personal notes.",
};

export default function SymptomsPage() {
  return <SymptomTrackerView />;
}
