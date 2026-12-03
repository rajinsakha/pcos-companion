import { BRAND } from "@/config/brand";
import {
  CURRENT_SCHEMA_VERSION,
  db,
  ensureBaseRecords,
  type PCOSCompanionDatabase,
} from "@/lib/db/schema";
import { backupEnvelopeSchema } from "@/lib/validation/schemas";
import type {
  AttachmentRecord,
  BackupEnvelope,
  SerializedAttachment,
} from "@/types/domain";

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function exportBackup(
  options: { includeAttachments?: boolean } = {},
  database: PCOSCompanionDatabase = db
): Promise<BackupEnvelope> {
  const includeAttachments = options.includeAttachments ?? false;

  const [
    profile,
    settings,
    periods,
    bleedingLogs,
    symptomEntries,
    clinicalConcerns,
    dailyCheckIns,
    mealEntries,
    hydrationLogs,
    activityEntries,
    sleepEntries,
    healthRecords,
    medications,
    appointments,
    clinicianQuestions,
    customCatalog,
    rawAttachments,
  ] = await Promise.all([
    database.profile.toArray(),
    database.settings.toArray(),
    database.periods.toArray(),
    database.bleedingLogs.toArray(),
    database.symptomEntries.toArray(),
    database.clinicalConcerns.toArray(),
    database.dailyCheckIns.toArray(),
    database.mealEntries.toArray(),
    database.hydrationLogs.toArray(),
    database.activityEntries.toArray(),
    database.sleepEntries.toArray(),
    database.healthRecords.toArray(),
    database.medications.toArray(),
    database.appointments.toArray(),
    database.clinicianQuestions.toArray(),
    database.customCatalog.toArray(),
    includeAttachments ? database.attachments.toArray() : Promise.resolve([]),
  ]);

  let attachments: SerializedAttachment[] | undefined;
  if (includeAttachments) {
    attachments = await Promise.all(
      rawAttachments.map(async (att) => ({
        id: att.id,
        recordId: att.recordId,
        filename: att.filename,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        base64Data: await blobToBase64(att.blob),
        createdAt: att.createdAt,
      }))
    );
  }

  return {
    app: BRAND.name,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    includesAttachments: includeAttachments,
    counts: {
      periods: periods.length,
      bleedingLogs: bleedingLogs.length,
      symptomEntries: symptomEntries.length,
      clinicalConcerns: clinicalConcerns.length,
      dailyCheckIns: dailyCheckIns.length,
      mealEntries: mealEntries.length,
      hydrationLogs: hydrationLogs.length,
      activityEntries: activityEntries.length,
      sleepEntries: sleepEntries.length,
      healthRecords: healthRecords.length,
      medications: medications.length,
      appointments: appointments.length,
      clinicianQuestions: clinicianQuestions.length,
      attachments: attachments?.length ?? 0,
    },
    data: {
      profile,
      settings,
      periods,
      bleedingLogs,
      symptomEntries,
      clinicalConcerns,
      dailyCheckIns,
      mealEntries,
      hydrationLogs,
      activityEntries,
      sleepEntries,
      healthRecords,
      medications,
      appointments,
      clinicianQuestions,
      customCatalog,
      ...(attachments ? { attachments } : {}),
    },
  };
}

export function parseAndValidateBackup(rawJson: string): BackupEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  const result = backupEnvelopeSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new Error(
      `Backup file failed validation${firstIssue ? `: ${firstIssue.path.join(".")} — ${firstIssue.message}` : "."}`
    );
  }
  return result.data;
}

export async function restoreBackupAtomically(
  envelope: BackupEnvelope,
  database: PCOSCompanionDatabase = db
): Promise<void> {
  // Re-validate before writing to guarantee zero partial writes on bad input
  const validated = backupEnvelopeSchema.parse(envelope);
  const { data } = validated;

  const decodedAttachments: AttachmentRecord[] = (data.attachments ?? []).map((att) => ({
    id: att.id,
    recordId: att.recordId,
    filename: att.filename,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    blob: base64ToBlob(att.base64Data, att.mimeType),
    createdAt: att.createdAt,
  }));

  await database.transaction(
    "rw",
    [
      database.profile,
      database.settings,
      database.periods,
      database.bleedingLogs,
      database.symptomEntries,
      database.clinicalConcerns,
      database.dailyCheckIns,
      database.mealEntries,
      database.hydrationLogs,
      database.activityEntries,
      database.sleepEntries,
      database.healthRecords,
      database.medications,
      database.appointments,
      database.clinicianQuestions,
      database.customCatalog,
      database.attachments,
    ],
    async () => {
      await Promise.all([
        database.profile.clear(),
        database.settings.clear(),
        database.periods.clear(),
        database.bleedingLogs.clear(),
        database.symptomEntries.clear(),
        database.clinicalConcerns.clear(),
        database.dailyCheckIns.clear(),
        database.mealEntries.clear(),
        database.hydrationLogs.clear(),
        database.activityEntries.clear(),
        database.sleepEntries.clear(),
        database.healthRecords.clear(),
        database.medications.clear(),
        database.appointments.clear(),
        database.clinicianQuestions.clear(),
        database.customCatalog.clear(),
        database.attachments.clear(),
      ]);

      await Promise.all([
        data.profile.length ? database.profile.bulkPut(data.profile) : Promise.resolve(),
        data.settings.length ? database.settings.bulkPut(data.settings) : Promise.resolve(),
        data.periods.length ? database.periods.bulkPut(data.periods) : Promise.resolve(),
        data.bleedingLogs.length
          ? database.bleedingLogs.bulkPut(data.bleedingLogs)
          : Promise.resolve(),
        data.symptomEntries.length
          ? database.symptomEntries.bulkPut(data.symptomEntries)
          : Promise.resolve(),
        data.clinicalConcerns.length
          ? database.clinicalConcerns.bulkPut(data.clinicalConcerns)
          : Promise.resolve(),
        data.dailyCheckIns.length
          ? database.dailyCheckIns.bulkPut(data.dailyCheckIns)
          : Promise.resolve(),
        data.mealEntries.length
          ? database.mealEntries.bulkPut(data.mealEntries)
          : Promise.resolve(),
        data.hydrationLogs.length
          ? database.hydrationLogs.bulkPut(data.hydrationLogs)
          : Promise.resolve(),
        data.activityEntries.length
          ? database.activityEntries.bulkPut(data.activityEntries)
          : Promise.resolve(),
        data.sleepEntries.length
          ? database.sleepEntries.bulkPut(data.sleepEntries)
          : Promise.resolve(),
        data.healthRecords.length
          ? database.healthRecords.bulkPut(data.healthRecords)
          : Promise.resolve(),
        data.medications.length
          ? database.medications.bulkPut(data.medications)
          : Promise.resolve(),
        data.appointments.length
          ? database.appointments.bulkPut(data.appointments)
          : Promise.resolve(),
        data.clinicianQuestions.length
          ? database.clinicianQuestions.bulkPut(data.clinicianQuestions)
          : Promise.resolve(),
        data.customCatalog.length
          ? database.customCatalog.bulkPut(data.customCatalog)
          : Promise.resolve(),
        decodedAttachments.length
          ? database.attachments.bulkPut(decodedAttachments)
          : Promise.resolve(),
      ]);
    }
  );

  await ensureBaseRecords(database);
}

export async function permanentlyDeleteAllData(
  database: PCOSCompanionDatabase = db
): Promise<void> {
  await database.transaction(
    "rw",
    [
      database.profile,
      database.settings,
      database.periods,
      database.bleedingLogs,
      database.symptomEntries,
      database.clinicalConcerns,
      database.dailyCheckIns,
      database.mealEntries,
      database.hydrationLogs,
      database.activityEntries,
      database.sleepEntries,
      database.healthRecords,
      database.medications,
      database.appointments,
      database.clinicianQuestions,
      database.customCatalog,
      database.attachments,
    ],
    async () => {
      await Promise.all([
        database.profile.clear(),
        database.settings.clear(),
        database.periods.clear(),
        database.bleedingLogs.clear(),
        database.symptomEntries.clear(),
        database.clinicalConcerns.clear(),
        database.dailyCheckIns.clear(),
        database.mealEntries.clear(),
        database.hydrationLogs.clear(),
        database.activityEntries.clear(),
        database.sleepEntries.clear(),
        database.healthRecords.clear(),
        database.medications.clear(),
        database.appointments.clear(),
        database.clinicianQuestions.clear(),
        database.customCatalog.clear(),
        database.attachments.clear(),
      ]);
    }
  );

  if (typeof window !== "undefined") {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // ignore storage access issues
    }
  }
}
