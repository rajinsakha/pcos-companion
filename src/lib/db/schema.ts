import Dexie, { type EntityTable } from "dexie";
import type {
  ActivityEntry,
  AppointmentEntry,
  AttachmentRecord,
  BleedingLog,
  ClinicalConcern,
  ClinicianQuestion,
  CustomCatalogItem,
  DailyCheckIn,
  HealthRecord,
  HydrationLog,
  MealEntry,
  MedicationEntry,
  PeriodEntry,
  Profile,
  Settings,
  SleepEntry,
  SymptomEntry,
} from "@/types/domain";

export const DB_NAME = "pcos-companion-db";
export const CURRENT_SCHEMA_VERSION = 1;

export class PCOSCompanionDatabase extends Dexie {
  profile!: EntityTable<Profile, "id">;
  settings!: EntityTable<Settings, "id">;
  periods!: EntityTable<PeriodEntry, "id">;
  bleedingLogs!: EntityTable<BleedingLog, "id">;
  symptomEntries!: EntityTable<SymptomEntry, "id">;
  clinicalConcerns!: EntityTable<ClinicalConcern, "id">;
  dailyCheckIns!: EntityTable<DailyCheckIn, "id">;
  mealEntries!: EntityTable<MealEntry, "id">;
  hydrationLogs!: EntityTable<HydrationLog, "id">;
  activityEntries!: EntityTable<ActivityEntry, "id">;
  sleepEntries!: EntityTable<SleepEntry, "id">;
  healthRecords!: EntityTable<HealthRecord, "id">;
  medications!: EntityTable<MedicationEntry, "id">;
  appointments!: EntityTable<AppointmentEntry, "id">;
  clinicianQuestions!: EntityTable<ClinicianQuestion, "id">;
  attachments!: EntityTable<AttachmentRecord, "id">;
  customCatalog!: EntityTable<CustomCatalogItem, "id">;

  constructor(name = DB_NAME) {
    super(name);

    this.version(1).stores({
      profile: "id",
      settings: "id",
      periods: "id, startDate, endDate",
      bleedingLogs: "id, &date, flowLevel",
      symptomEntries: "id, date, category, symptomKey",
      clinicalConcerns: "id, date, concernType",
      dailyCheckIns: "id, &date",
      mealEntries: "id, date, mealType",
      hydrationLogs: "id, &date",
      activityEntries: "id, date, activityType",
      sleepEntries: "id, &date",
      healthRecords: "id, recordType, date",
      medications: "id, isActive, startDate",
      appointments: "id, date, followUpDate",
      clinicianQuestions: "id, appointmentId, isAnswered",
      attachments: "id, recordId",
      customCatalog: "id, kind, label",
    });
  }
}

export const db = new PCOSCompanionDatabase();

export const DEFAULT_PROFILE_ID = "primary-profile";
export const DEFAULT_SETTINGS_ID = "default-settings";

export function createDefaultSettings(): Settings {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_SETTINGS_ID,
    enabledTrackers: {
      symptoms: true,
      nutrition: true,
      activity: true,
      sleep: true,
      moodStress: true,
    },
    showCyclePredictions: true,
    waterUnit: "glasses",
    theme: "system",
    reminders: {
      dailyCheckInReminder: true,
      dailyCheckInTime: "20:00",
      appointmentReminders: true,
      browserNotificationsEnabled: false,
    },
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultProfile(): Profile {
  const now = new Date().toISOString();
  return {
    id: DEFAULT_PROFILE_ID,
    diagnosisStatus: "diagnosed",
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function ensureBaseRecords(
  database: PCOSCompanionDatabase = db
): Promise<{ profile: Profile; settings: Settings }> {
  let profile = await database.profile.get(DEFAULT_PROFILE_ID);
  if (!profile) {
    profile = createDefaultProfile();
    await database.profile.put(profile);
  }

  let settings = await database.settings.get(DEFAULT_SETTINGS_ID);
  if (!settings) {
    settings = createDefaultSettings();
    await database.settings.put(settings);
  }

  return { profile, settings };
}

export interface StorageStatus {
  supported: boolean;
  persisted: boolean | null;
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  if (typeof navigator === "undefined" || !("storage" in navigator)) {
    return { supported: false, persisted: null, usageBytes: null, quotaBytes: null };
  }
  try {
    const persisted =
      typeof navigator.storage.persisted === "function"
        ? await navigator.storage.persisted()
        : null;
    const estimate =
      typeof navigator.storage.estimate === "function"
        ? await navigator.storage.estimate()
        : null;
    return {
      supported: true,
      persisted,
      usageBytes: estimate?.usage ?? null,
      quotaBytes: estimate?.quota ?? null,
    };
  } catch {
    return { supported: false, persisted: null, usageBytes: null, quotaBytes: null };
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !("storage" in navigator) ||
    typeof navigator.storage.persist !== "function"
  ) {
    return false;
  }
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function isQuotaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String((error as { name?: unknown }).name) : "";
  return name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED";
}
