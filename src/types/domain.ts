/**
 * Calendar date in local ISO date-only format: YYYY-MM-DD.
 * Never store calendar dates as timezone-shifted UTC timestamps.
 */
export type ISODate = string;

/** Full ISO-8601 UTC timestamp for audit metadata (createdAt, updatedAt). */
export type ISOTimestamp = string;

export interface BaseEntity {
  id: string;
  createdAt: ISOTimestamp;
  updatedAt: ISOTimestamp;
}

export type DiagnosisStatus =
  | "diagnosed"
  | "investigating"
  | "learning"
  | "prefer_not_to_say";

export type TrackerModuleKey =
  | "symptoms"
  | "nutrition"
  | "activity"
  | "sleep"
  | "moodStress";

export type EnabledTrackers = Record<TrackerModuleKey, boolean>;

export interface Profile extends BaseEntity {
  displayName?: string;
  dateOfBirth?: ISODate;
  diagnosisStatus: DiagnosisStatus;
  diagnosisDate?: ISODate;
  diagnosisNotes?: string;
  onboardingCompleted: boolean;
}

export interface ReminderPreferences {
  dailyCheckInReminder: boolean;
  dailyCheckInTime: string; // HH:mm
  appointmentReminders: boolean;
  browserNotificationsEnabled: boolean;
}

export type ThemePreference = "system" | "light" | "dark";

export interface Settings extends BaseEntity {
  enabledTrackers: EnabledTrackers;
  showCyclePredictions: boolean;
  waterUnit: "glasses" | "ml";
  theme: ThemePreference;
  reminders: ReminderPreferences;
  privacyAcknowledgedAt?: ISOTimestamp;
  schemaVersion: number;
}

export interface PeriodEntry extends BaseEntity {
  startDate: ISODate;
  endDate?: ISODate;
  notes?: string;
}

export type FlowLevel =
  | "none"
  | "spotting"
  | "light"
  | "medium"
  | "heavy"
  | "very_heavy";

export interface BleedingLog extends BaseEntity {
  date: ISODate;
  flowLevel: FlowLevel;
  isSpotting: boolean;
  padChangeUnder2Hours: boolean;
  disruptsDailyLife: boolean;
  hasCramps: boolean;
  painScore?: number; // 0-10
  notes?: string;
}

export type SymptomCategory =
  | "menstrual"
  | "abdominal_digestive"
  | "skin_hair"
  | "general_wellbeing"
  | "custom";

export type CycleContext =
  | "before_period"
  | "during_period"
  | "after_period"
  | "not_sure";

export interface SymptomEntry extends BaseEntity {
  date: ISODate;
  occurredAt?: ISOTimestamp;
  category: SymptomCategory;
  symptomKey: string;
  symptomLabel: string;
  severity: number; // 1-5
  durationMinutes?: number;
  cycleContext?: CycleContext;
  isSuddenSevere?: boolean;
  notes?: string;
}

export type ClinicalConcernType =
  | "abdominal_lump_or_swelling"
  | "bleeding_with_systemic_symptoms"
  | "other";

export interface ClinicalConcern extends BaseEntity {
  date: ISODate;
  concernType: ClinicalConcernType;
  notes: string;
  discussedWithClinician: boolean;
}

export type MoodOption =
  | "great"
  | "calm"
  | "neutral"
  | "anxious"
  | "irritable"
  | "sad";

export type StressLevel = "low" | "moderate" | "high";

export interface DailyCheckIn extends BaseEntity {
  date: ISODate;
  mood?: MoodOption;
  stressLevel?: StressLevel;
  painScore?: number; // 0-10
  notes?: string;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type NutritionTag =
  | "protein"
  | "fibre"
  | "fruits_veg"
  | "whole_grains"
  | "healthy_fats";

export interface MealEntry extends BaseEntity {
  date: ISODate;
  mealType: MealType;
  foodNotes: string;
  tags: NutritionTag[];
}

export interface HydrationLog extends BaseEntity {
  date: ISODate;
  waterCount: number; // glasses or ml depending on settings/unit stored alongside
  waterUnit: "glasses" | "ml";
  sugaryDrinks?: number;
  notes?: string;
}

export type ActivityType =
  | "walking"
  | "cycling"
  | "strength_training"
  | "yoga"
  | "stretching"
  | "swimming"
  | "custom";

export type ActivityIntensity = "gentle" | "moderate" | "vigorous";

export interface ActivityEntry extends BaseEntity {
  date: ISODate;
  activityType: ActivityType;
  customLabel?: string;
  durationMinutes: number;
  intensity?: ActivityIntensity;
  notes?: string;
}

export interface SleepEntry extends BaseEntity {
  date: ISODate;
  bedtime?: string; // HH:mm
  wakeTime?: string; // HH:mm
  durationMinutes?: number;
  quality?: number; // 1-5
  interruptions?: number;
  notes?: string;
}

export type HealthRecordType = "blood_test" | "ultrasound" | "clinical_note";

export interface HealthRecord extends BaseEntity {
  recordType: HealthRecordType;
  date: ISODate;
  title: string; // e.g., "Free Testosterone", "Pelvic Ultrasound"
  value?: string; // Stored strictly as original string to avoid silent coercion
  unit?: string;
  referenceRange?: string;
  source?: string; // Lab / clinic / provider
  notes?: string;
}

export interface MedicationEntry extends BaseEntity {
  name: string;
  dosage?: string;
  frequency?: string;
  prescribedBy?: string;
  startDate?: ISODate;
  endDate?: ISODate;
  isActive: boolean;
  notes?: string;
}

export interface AppointmentEntry extends BaseEntity {
  date: ISODate;
  clinicianName: string;
  specialty?: string;
  clinic?: string;
  clinicalRecommendations?: string;
  notes?: string;
  followUpDate?: ISODate;
}

export interface ClinicianQuestion extends BaseEntity {
  appointmentId?: string;
  question: string;
  isAnswered: boolean;
  answerNotes?: string;
}

export interface AttachmentRecord {
  id: string;
  recordId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  createdAt: ISOTimestamp;
}

export interface SerializedAttachment {
  id: string;
  recordId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  createdAt: ISOTimestamp;
}

export interface CustomCatalogItem extends BaseEntity {
  kind: "symptom" | "activity";
  category?: SymptomCategory;
  label: string;
}

export interface BackupDataPayload {
  profile: Profile[];
  settings: Settings[];
  periods: PeriodEntry[];
  bleedingLogs: BleedingLog[];
  symptomEntries: SymptomEntry[];
  clinicalConcerns: ClinicalConcern[];
  dailyCheckIns: DailyCheckIn[];
  mealEntries: MealEntry[];
  hydrationLogs: HydrationLog[];
  activityEntries: ActivityEntry[];
  sleepEntries: SleepEntry[];
  healthRecords: HealthRecord[];
  medications: MedicationEntry[];
  appointments: AppointmentEntry[];
  clinicianQuestions: ClinicianQuestion[];
  customCatalog: CustomCatalogItem[];
  attachments?: SerializedAttachment[];
}

export interface BackupEnvelope {
  app: string;
  schemaVersion: number;
  exportedAt: ISOTimestamp;
  includesAttachments: boolean;
  counts: Record<string, number>;
  data: BackupDataPayload;
}
