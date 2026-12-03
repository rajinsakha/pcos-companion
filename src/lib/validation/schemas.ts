import { z } from "zod";

export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isoDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, "Date must be in YYYY-MM-DD format")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, "Invalid calendar date");

export const optionalIsoDateSchema = z
  .union([isoDateSchema, z.literal("")])
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const timeHHMMSchema = z
  .string()
  .regex(TIME_HHMM_REGEX, "Time must be in HH:MM format");

export const optionalTimeSchema = z
  .union([timeHHMMSchema, z.literal("")])
  .optional()
  .transform((v) => (v === "" ? undefined : v));

const shortText = (max = 120) => z.string().trim().max(max);
const longText = (max = 2000) => z.string().trim().max(max);

export const diagnosisStatusSchema = z.enum([
  "diagnosed",
  "investigating",
  "learning",
  "prefer_not_to_say",
]);

export const enabledTrackersSchema = z.object({
  symptoms: z.boolean(),
  nutrition: z.boolean(),
  activity: z.boolean(),
  sleep: z.boolean(),
  moodStress: z.boolean(),
});

export const profileInputSchema = z.object({
  displayName: shortText(80).optional(),
  dateOfBirth: optionalIsoDateSchema,
  diagnosisStatus: diagnosisStatusSchema.default("diagnosed"),
  diagnosisDate: optionalIsoDateSchema,
  diagnosisNotes: longText(1000).optional(),
  onboardingCompleted: z.boolean().default(false),
});

export const settingsInputSchema = z.object({
  enabledTrackers: enabledTrackersSchema,
  showCyclePredictions: z.boolean(),
  waterUnit: z.enum(["glasses", "ml"]),
  theme: z.enum(["system", "light", "dark"]).default("system"),
  reminders: z.object({
    dailyCheckInReminder: z.boolean(),
    dailyCheckInTime: timeHHMMSchema,
    appointmentReminders: z.boolean(),
    browserNotificationsEnabled: z.boolean(),
  }),
  privacyAcknowledgedAt: z.string().optional(),
  schemaVersion: z.number().int().min(1).default(1),
});

export const periodInputSchema = z
  .object({
    startDate: isoDateSchema,
    endDate: optionalIsoDateSchema,
    notes: longText(1000).optional(),
  })
  .refine(
    (data) => !data.endDate || data.endDate >= data.startDate,
    {
      message: "End date must be on or after the start date",
      path: ["endDate"],
    }
  );

export const flowLevelSchema = z.enum([
  "none",
  "spotting",
  "light",
  "medium",
  "heavy",
  "very_heavy",
]);

export const bleedingLogInputSchema = z.object({
  date: isoDateSchema,
  flowLevel: flowLevelSchema,
  isSpotting: z.boolean().default(false),
  padChangeUnder2Hours: z.boolean().default(false),
  disruptsDailyLife: z.boolean().default(false),
  hasCramps: z.boolean().default(false),
  painScore: z.number().int().min(0).max(10).optional(),
  notes: longText(1000).optional(),
});

export const symptomCategorySchema = z.enum([
  "menstrual",
  "abdominal_digestive",
  "skin_hair",
  "general_wellbeing",
  "custom",
]);

export const cycleContextSchema = z.enum([
  "before_period",
  "during_period",
  "after_period",
  "not_sure",
]);

export const symptomEntryInputSchema = z.object({
  date: isoDateSchema,
  occurredAt: z.string().optional(),
  category: symptomCategorySchema,
  symptomKey: z.string().trim().min(1).max(80),
  symptomLabel: z.string().trim().min(1, "Symptom name is required").max(100),
  severity: z.number().int().min(1).max(5),
  durationMinutes: z.number().int().min(1).max(1440 * 14).optional(),
  cycleContext: cycleContextSchema.optional(),
  isSuddenSevere: z.boolean().optional(),
  notes: longText(1000).optional(),
});

export const clinicalConcernInputSchema = z.object({
  date: isoDateSchema,
  concernType: z.enum([
    "abdominal_lump_or_swelling",
    "bleeding_with_systemic_symptoms",
    "other",
  ]),
  notes: z.string().trim().min(1, "Please describe the concern").max(2000),
  discussedWithClinician: z.boolean().default(false),
});

export const moodOptionSchema = z.enum([
  "great",
  "calm",
  "neutral",
  "anxious",
  "irritable",
  "sad",
]);

export const stressLevelSchema = z.enum(["low", "moderate", "high"]);

export const dailyCheckInInputSchema = z.object({
  date: isoDateSchema,
  mood: moodOptionSchema.optional(),
  stressLevel: stressLevelSchema.optional(),
  painScore: z.number().int().min(0).max(10).optional(),
  notes: longText(1500).optional(),
});

export const mealEntryInputSchema = z.object({
  date: isoDateSchema,
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  foodNotes: z.string().trim().min(1, "Please add a short food note").max(500),
  tags: z
    .array(
      z.enum(["protein", "fibre", "fruits_veg", "whole_grains", "healthy_fats"])
    )
    .default([]),
});

export const hydrationLogInputSchema = z.object({
  date: isoDateSchema,
  waterCount: z.number().min(0).max(10000),
  waterUnit: z.enum(["glasses", "ml"]),
  sugaryDrinks: z.number().int().min(0).max(50).optional(),
  notes: longText(500).optional(),
});

export const activityEntryInputSchema = z
  .object({
    date: isoDateSchema,
    activityType: z.enum([
      "walking",
      "cycling",
      "strength_training",
      "yoga",
      "stretching",
      "swimming",
      "custom",
    ]),
    customLabel: shortText(80).optional(),
    durationMinutes: z.number().int().min(1, "Duration must be at least 1 minute").max(1440),
    intensity: z.enum(["gentle", "moderate", "vigorous"]).optional(),
    notes: longText(1000).optional(),
  })
  .refine(
    (data) => data.activityType !== "custom" || Boolean(data.customLabel?.trim()),
    {
      message: "Please name your custom activity",
      path: ["customLabel"],
    }
  );

export const sleepEntryInputSchema = z.object({
  date: isoDateSchema,
  bedtime: optionalTimeSchema,
  wakeTime: optionalTimeSchema,
  durationMinutes: z.number().int().min(0).max(1440).optional(),
  quality: z.number().int().min(1).max(5).optional(),
  interruptions: z.number().int().min(0).max(30).optional(),
  notes: longText(1000).optional(),
});

export const healthRecordInputSchema = z.object({
  recordType: z.enum(["blood_test", "ultrasound", "clinical_note"]),
  date: isoDateSchema,
  title: z.string().trim().min(1, "Record name is required").max(160),
  value: shortText(120).optional(),
  unit: shortText(60).optional(),
  referenceRange: shortText(120).optional(),
  source: shortText(160).optional(),
  notes: longText(4000).optional(),
});

export const medicationInputSchema = z
  .object({
    name: z.string().trim().min(1, "Medication name is required").max(160),
    dosage: shortText(80).optional(),
    frequency: shortText(100).optional(),
    prescribedBy: shortText(120).optional(),
    startDate: optionalIsoDateSchema,
    endDate: optionalIsoDateSchema,
    isActive: z.boolean().default(true),
    notes: longText(1500).optional(),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: "End date must be on or after the start date",
      path: ["endDate"],
    }
  );

export const appointmentInputSchema = z.object({
  date: isoDateSchema,
  clinicianName: z.string().trim().min(1, "Clinician name is required").max(160),
  specialty: shortText(120).optional(),
  clinic: shortText(160).optional(),
  clinicalRecommendations: longText(3000).optional(),
  notes: longText(3000).optional(),
  followUpDate: optionalIsoDateSchema,
});

export const clinicianQuestionInputSchema = z.object({
  appointmentId: z.string().optional(),
  question: z.string().trim().min(1, "Please enter your question").max(500),
  isAnswered: z.boolean().default(false),
  answerNotes: longText(1500).optional(),
});

export const customCatalogInputSchema = z.object({
  kind: z.enum(["symptom", "activity"]),
  category: symptomCategorySchema.optional(),
  label: z.string().trim().min(1, "Name is required").max(80),
});

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const baseEntityFields = {
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
};

export const backupEnvelopeSchema = z.object({
  app: z.string().min(1),
  schemaVersion: z.number().int().min(1).max(10),
  exportedAt: z.string().min(1),
  includesAttachments: z.boolean(),
  counts: z.record(z.string(), z.number().int().nonnegative()),
  data: z.object({
    profile: z.array(profileInputSchema.extend(baseEntityFields)),
    settings: z.array(settingsInputSchema.extend(baseEntityFields)),
    periods: z.array(periodInputSchema.and(z.object(baseEntityFields))),
    bleedingLogs: z.array(bleedingLogInputSchema.extend(baseEntityFields)),
    symptomEntries: z.array(symptomEntryInputSchema.extend(baseEntityFields)),
    clinicalConcerns: z.array(clinicalConcernInputSchema.extend(baseEntityFields)),
    dailyCheckIns: z.array(dailyCheckInInputSchema.extend(baseEntityFields)),
    mealEntries: z.array(mealEntryInputSchema.extend(baseEntityFields)),
    hydrationLogs: z.array(hydrationLogInputSchema.extend(baseEntityFields)),
    activityEntries: z.array(activityEntryInputSchema.and(z.object(baseEntityFields))),
    sleepEntries: z.array(sleepEntryInputSchema.extend(baseEntityFields)),
    healthRecords: z.array(healthRecordInputSchema.extend(baseEntityFields)),
    medications: z.array(medicationInputSchema.and(z.object(baseEntityFields))),
    appointments: z.array(appointmentInputSchema.extend(baseEntityFields)),
    clinicianQuestions: z.array(clinicianQuestionInputSchema.extend(baseEntityFields)),
    customCatalog: z.array(customCatalogInputSchema.extend(baseEntityFields)),
    attachments: z
      .array(
        z.object({
          id: z.string().min(1),
          recordId: z.string().min(1),
          filename: z.string().min(1).max(255),
          mimeType: z.string().min(1).max(120),
          sizeBytes: z.number().int().nonnegative().max(MAX_ATTACHMENT_BYTES),
          base64Data: z.string(),
          createdAt: z.string().min(1),
        })
      )
      .optional(),
  }),
});
