import type { z } from "zod";
import {
  DEFAULT_PROFILE_ID,
  DEFAULT_SETTINGS_ID,
  db,
  ensureBaseRecords,
  type PCOSCompanionDatabase,
} from "@/lib/db/schema";
import { generateId, nowIso } from "@/lib/utils";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_BYTES,
  activityEntryInputSchema,
  appointmentInputSchema,
  bleedingLogInputSchema,
  clinicalConcernInputSchema,
  clinicianQuestionInputSchema,
  customCatalogInputSchema,
  dailyCheckInInputSchema,
  healthRecordInputSchema,
  hydrationLogInputSchema,
  mealEntryInputSchema,
  medicationInputSchema,
  periodInputSchema,
  profileInputSchema,
  settingsInputSchema,
  sleepEntryInputSchema,
  symptomEntryInputSchema,
} from "@/lib/validation/schemas";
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

export async function saveProfile(
  input: Partial<z.input<typeof profileInputSchema>>,
  database: PCOSCompanionDatabase = db
): Promise<Profile> {
  const { profile: existing } = await ensureBaseRecords(database);
  const parsed = profileInputSchema.parse({
    displayName: input.displayName ?? existing.displayName,
    dateOfBirth: input.dateOfBirth ?? existing.dateOfBirth,
    diagnosisStatus: input.diagnosisStatus ?? existing.diagnosisStatus,
    diagnosisDate: input.diagnosisDate ?? existing.diagnosisDate,
    diagnosisNotes: input.diagnosisNotes ?? existing.diagnosisNotes,
    onboardingCompleted: input.onboardingCompleted ?? existing.onboardingCompleted,
  });

  const updated: Profile = {
    ...existing,
    ...parsed,
    id: DEFAULT_PROFILE_ID,
    updatedAt: nowIso(),
  };
  await database.profile.put(updated);
  return updated;
}

export async function saveSettings(
  input: Partial<z.input<typeof settingsInputSchema>>,
  database: PCOSCompanionDatabase = db
): Promise<Settings> {
  const { settings: existing } = await ensureBaseRecords(database);
  const parsed = settingsInputSchema.parse({
    enabledTrackers: input.enabledTrackers ?? existing.enabledTrackers,
    showCyclePredictions: input.showCyclePredictions ?? existing.showCyclePredictions,
    waterUnit: input.waterUnit ?? existing.waterUnit,
    theme: input.theme ?? existing.theme ?? "system",
    reminders: input.reminders ?? existing.reminders,
    privacyAcknowledgedAt: input.privacyAcknowledgedAt ?? existing.privacyAcknowledgedAt,
    schemaVersion: input.schemaVersion ?? existing.schemaVersion,
  });

  const updated: Settings = {
    ...existing,
    ...parsed,
    id: DEFAULT_SETTINGS_ID,
    updatedAt: nowIso(),
  };
  await database.settings.put(updated);
  return updated;
}

export async function upsertPeriod(
  input: z.input<typeof periodInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<PeriodEntry> {
  const parsed = periodInputSchema.parse(input);
  const existing = id ? await database.periods.get(id) : undefined;
  const now = nowIso();
  const entry: PeriodEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.periods.put(entry);
  return entry;
}

export async function deletePeriod(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.periods.delete(id);
}

export async function upsertBleedingLog(
  input: z.input<typeof bleedingLogInputSchema>,
  database: PCOSCompanionDatabase = db
): Promise<BleedingLog> {
  const parsed = bleedingLogInputSchema.parse(input);
  const existing = await database.bleedingLogs.where("date").equals(parsed.date).first();
  const now = nowIso();
  const entry: BleedingLog = {
    id: existing?.id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.bleedingLogs.put(entry);
  return entry;
}

export async function deleteBleedingLog(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.bleedingLogs.delete(id);
}

export async function saveSymptomEntry(
  input: z.input<typeof symptomEntryInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<SymptomEntry> {
  const parsed = symptomEntryInputSchema.parse(input);
  const existing = id ? await database.symptomEntries.get(id) : undefined;
  const now = nowIso();
  const entry: SymptomEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.symptomEntries.put(entry);
  return entry;
}

export async function deleteSymptomEntry(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.symptomEntries.delete(id);
}

export async function saveClinicalConcern(
  input: z.input<typeof clinicalConcernInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<ClinicalConcern> {
  const parsed = clinicalConcernInputSchema.parse(input);
  const existing = id ? await database.clinicalConcerns.get(id) : undefined;
  const now = nowIso();
  const entry: ClinicalConcern = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.clinicalConcerns.put(entry);
  return entry;
}

export async function deleteClinicalConcern(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.clinicalConcerns.delete(id);
}

export async function upsertDailyCheckIn(
  input: z.input<typeof dailyCheckInInputSchema>,
  database: PCOSCompanionDatabase = db
): Promise<DailyCheckIn> {
  const parsed = dailyCheckInInputSchema.parse(input);
  const existing = await database.dailyCheckIns.where("date").equals(parsed.date).first();
  const now = nowIso();
  const entry: DailyCheckIn = {
    id: existing?.id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.dailyCheckIns.put(entry);
  return entry;
}

export async function saveMealEntry(
  input: z.input<typeof mealEntryInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<MealEntry> {
  const parsed = mealEntryInputSchema.parse(input);
  const existing = id ? await database.mealEntries.get(id) : undefined;
  const now = nowIso();
  const entry: MealEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.mealEntries.put(entry);
  return entry;
}

export async function deleteMealEntry(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.mealEntries.delete(id);
}

export async function upsertHydrationLog(
  input: z.input<typeof hydrationLogInputSchema>,
  database: PCOSCompanionDatabase = db
): Promise<HydrationLog> {
  const parsed = hydrationLogInputSchema.parse(input);
  const existing = await database.hydrationLogs.where("date").equals(parsed.date).first();
  const now = nowIso();
  const entry: HydrationLog = {
    id: existing?.id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.hydrationLogs.put(entry);
  return entry;
}

export async function saveActivityEntry(
  input: z.input<typeof activityEntryInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<ActivityEntry> {
  const parsed = activityEntryInputSchema.parse(input);
  const existing = id ? await database.activityEntries.get(id) : undefined;
  const now = nowIso();
  const entry: ActivityEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.activityEntries.put(entry);
  return entry;
}

export async function deleteActivityEntry(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.activityEntries.delete(id);
}

export async function upsertSleepEntry(
  input: z.input<typeof sleepEntryInputSchema>,
  database: PCOSCompanionDatabase = db
): Promise<SleepEntry> {
  const parsed = sleepEntryInputSchema.parse(input);
  const existing = await database.sleepEntries.where("date").equals(parsed.date).first();
  const now = nowIso();
  const entry: SleepEntry = {
    id: existing?.id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.sleepEntries.put(entry);
  return entry;
}

export async function deleteSleepEntry(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.sleepEntries.delete(id);
}

export async function saveHealthRecord(
  input: z.input<typeof healthRecordInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<HealthRecord> {
  const parsed = healthRecordInputSchema.parse(input);
  const existing = id ? await database.healthRecords.get(id) : undefined;
  const now = nowIso();
  const entry: HealthRecord = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.healthRecords.put(entry);
  return entry;
}

export async function deleteHealthRecord(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.transaction("rw", [database.healthRecords, database.attachments], async () => {
    await database.attachments.where("recordId").equals(id).delete();
    await database.healthRecords.delete(id);
  });
}

export async function saveAttachment(
  recordId: string,
  file: File,
  database: PCOSCompanionDatabase = db
): Promise<AttachmentRecord> {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error("File is larger than the 5 MB attachment limit.");
  }
  if (
    !ALLOWED_ATTACHMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number]
    )
  ) {
    throw new Error("Supported formats are PDF, JPEG, PNG, and WebP.");
  }
  const entry: AttachmentRecord = {
    id: generateId(),
    recordId,
    filename: file.name.slice(0, 255),
    mimeType: file.type,
    sizeBytes: file.size,
    blob: file,
    createdAt: nowIso(),
  };
  await database.attachments.put(entry);
  return entry;
}

export async function deleteAttachment(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.attachments.delete(id);
}

export async function saveMedication(
  input: z.input<typeof medicationInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<MedicationEntry> {
  const parsed = medicationInputSchema.parse(input);
  const existing = id ? await database.medications.get(id) : undefined;
  const now = nowIso();
  const entry: MedicationEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.medications.put(entry);
  return entry;
}

export async function deleteMedication(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.medications.delete(id);
}

export async function saveAppointment(
  input: z.input<typeof appointmentInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<AppointmentEntry> {
  const parsed = appointmentInputSchema.parse(input);
  const existing = id ? await database.appointments.get(id) : undefined;
  const now = nowIso();
  const entry: AppointmentEntry = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.appointments.put(entry);
  return entry;
}

export async function deleteAppointment(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.appointments.delete(id);
}

export async function saveClinicianQuestion(
  input: z.input<typeof clinicianQuestionInputSchema>,
  id?: string,
  database: PCOSCompanionDatabase = db
): Promise<ClinicianQuestion> {
  const parsed = clinicianQuestionInputSchema.parse(input);
  const existing = id ? await database.clinicianQuestions.get(id) : undefined;
  const now = nowIso();
  const entry: ClinicianQuestion = {
    id: existing?.id ?? id ?? generateId(),
    ...parsed,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await database.clinicianQuestions.put(entry);
  return entry;
}

export async function deleteClinicianQuestion(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.clinicianQuestions.delete(id);
}

export async function addCustomCatalogItem(
  input: z.input<typeof customCatalogInputSchema>,
  database: PCOSCompanionDatabase = db
): Promise<CustomCatalogItem> {
  const parsed = customCatalogInputSchema.parse(input);
  const now = nowIso();
  const entry: CustomCatalogItem = {
    id: generateId(),
    ...parsed,
    createdAt: now,
    updatedAt: now,
  };
  await database.customCatalog.put(entry);
  return entry;
}

export async function deleteCustomCatalogItem(
  id: string,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.customCatalog.delete(id);
}
