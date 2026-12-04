import type { Metadata } from "next";
import { NutritionTrackerView } from "@/features/lifestyle/nutrition-tracker-view";

export const metadata: Metadata = {
  title: "Nutrition & Hydration",
  description: "Supportive meal and hydration logging with zero calorie targets or food scoring.",
  alternates: { canonical: "/log/nutrition" },
};

export default function NutritionPage() {
  return <NutritionTrackerView />;
}
