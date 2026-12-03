import type {
  ActivityType,
  FlowLevel,
  MealType,
  MoodOption,
  NutritionTag,
  StressLevel,
  SymptomCategory,
  TrackerModuleKey,
} from "@/types/domain";

export interface BuiltInSymptom {
  key: string;
  label: string;
  category: Exclude<SymptomCategory, "custom">;
  isSystemicRedFlag?: boolean;
}

export const SYMPTOM_CATEGORIES: {
  key: SymptomCategory;
  label: string;
  description: string;
}[] = [
  {
    key: "menstrual",
    label: "Menstrual",
    description: "Cramps, pelvic pain, bleeding patterns, and breast tenderness",
  },
  {
    key: "abdominal_digestive",
    label: "Abdominal & digestive",
    description: "Bloating, abdominal discomfort, and digestion",
  },
  {
    key: "skin_hair",
    label: "Skin & hair",
    description: "Acne, oily skin, hair thinning, or facial/body hair changes",
  },
  {
    key: "general_wellbeing",
    label: "General wellbeing",
    description: "Fatigue, headaches, mood shifts, energy, and sleep difficulty",
  },
  {
    key: "custom",
    label: "Custom",
    description: "Symptoms you have added yourself",
  },
];

export const BUILT_IN_SYMPTOMS: BuiltInSymptom[] = [
  // Menstrual
  { key: "cramps", label: "Cramps", category: "menstrual" },
  { key: "pelvic_pain", label: "Pelvic pain", category: "menstrual" },
  { key: "heavy_bleeding", label: "Heavy bleeding", category: "menstrual" },
  { key: "spotting", label: "Spotting", category: "menstrual" },
  { key: "breast_tenderness", label: "Breast tenderness", category: "menstrual" },
  // Abdominal / digestive
  { key: "bloating", label: "Bloating", category: "abdominal_digestive" },
  {
    key: "abdominal_discomfort",
    label: "Abdominal discomfort",
    category: "abdominal_digestive",
  },
  { key: "constipation", label: "Constipation", category: "abdominal_digestive" },
  {
    key: "digestive_discomfort",
    label: "Digestive discomfort",
    category: "abdominal_digestive",
  },
  // Skin and hair
  { key: "acne", label: "Acne", category: "skin_hair" },
  { key: "oily_skin", label: "Oily skin", category: "skin_hair" },
  { key: "hair_thinning", label: "Hair thinning", category: "skin_hair" },
  {
    key: "facial_body_hair",
    label: "Increased facial or body hair",
    category: "skin_hair",
  },
  // General wellbeing
  { key: "fatigue", label: "Fatigue", category: "general_wellbeing" },
  { key: "headache", label: "Headache", category: "general_wellbeing" },
  { key: "mood_changes", label: "Mood changes", category: "general_wellbeing" },
  { key: "low_energy", label: "Low energy", category: "general_wellbeing" },
  { key: "sleep_difficulty", label: "Sleep difficulty", category: "general_wellbeing" },
  // Systemic red-flag options (explicitly checked alongside bleeding on Page 9)
  {
    key: "dizziness_or_fainting",
    label: "Dizziness or fainting",
    category: "general_wellbeing",
    isSystemicRedFlag: true,
  },
  {
    key: "marked_weakness",
    label: "Marked weakness",
    category: "general_wellbeing",
    isSystemicRedFlag: true,
  },
  {
    key: "breathlessness_or_chest",
    label: "Breathlessness or chest symptoms",
    category: "general_wellbeing",
    isSystemicRedFlag: true,
  },
];

export const QUICK_CHECKIN_SYMPTOM_KEYS = [
  "cramps",
  "bloating",
  "fatigue",
  "headache",
  "acne",
  "mood_changes",
] as const;

export const FLOW_LEVELS: {
  value: FlowLevel;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  { value: "none", label: "None", shortLabel: "None", description: "No bleeding today" },
  {
    value: "spotting",
    label: "Spotting",
    shortLabel: "Spot",
    description: "Very light traces or spotting",
  },
  { value: "light", label: "Light", shortLabel: "Light", description: "Light menstrual flow" },
  { value: "medium", label: "Medium", shortLabel: "Med", description: "Moderate menstrual flow" },
  { value: "heavy", label: "Heavy", shortLabel: "Heavy", description: "Heavy menstrual flow" },
  {
    value: "very_heavy",
    label: "Very heavy",
    shortLabel: "V. Heavy",
    description: "Soaking through quickly or disrupting daily life",
  },
];

export const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
];

export const NUTRITION_TAGS: { value: NutritionTag; label: string }[] = [
  { value: "protein", label: "Protein-rich" },
  { value: "fibre", label: "Fibre-rich" },
  { value: "fruits_veg", label: "Fruits & vegetables" },
  { value: "whole_grains", label: "Whole grains" },
  { value: "healthy_fats", label: "Healthy fats" },
];

export const ACTIVITY_TYPES: { value: ActivityType; label: string }[] = [
  { value: "walking", label: "Walking" },
  { value: "cycling", label: "Cycling" },
  { value: "strength_training", label: "Strength training" },
  { value: "yoga", label: "Yoga" },
  { value: "stretching", label: "Stretching" },
  { value: "swimming", label: "Swimming" },
  { value: "custom", label: "Custom activity" },
];

export const MOOD_OPTIONS: { value: MoodOption; label: string }[] = [
  { value: "great", label: "Great" },
  { value: "calm", label: "Calm" },
  { value: "neutral", label: "Neutral" },
  { value: "anxious", label: "Anxious" },
  { value: "irritable", label: "Irritable" },
  { value: "sad", label: "Sad" },
];

export const STRESS_LEVELS: { value: StressLevel; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "moderate", label: "Moderate" },
  { value: "high", label: "High" },
];

export const TRACKER_MODULES: {
  key: TrackerModuleKey;
  label: string;
  description: string;
  href: string;
}[] = [
  {
    key: "symptoms",
    label: "Symptoms",
    description: "Cramps, skin, digestion, energy, and custom symptoms",
    href: "/log/symptoms",
  },
  {
    key: "nutrition",
    label: "Nutrition & hydration",
    description: "Meals, optional food-group tags, and water intake",
    href: "/log/nutrition",
  },
  {
    key: "activity",
    label: "Movement",
    description: "Enjoyable physical activity and rest",
    href: "/log/activity",
  },
  {
    key: "sleep",
    label: "Sleep",
    description: "Bedtime, wake time, quality, and interruptions",
    href: "/log/sleep",
  },
  {
    key: "moodStress",
    label: "Mood & stress",
    description: "Daily check-in for mood and stress level",
    href: "/log",
  },
];
