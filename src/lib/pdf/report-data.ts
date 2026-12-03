import { BRAND } from "@/config/brand";
import { CLINICAL_COPY } from "@/constants/clinical-copy";
import { computeCycleHistory } from "@/lib/calculations/cycle";
import { buildInsightsSummary } from "@/lib/calculations/insights";
import type {
  ActivityEntry,
  AppointmentEntry,
  BleedingLog,
  ClinicalConcern,
  ClinicianQuestion,
  DailyCheckIn,
  HealthRecord,
  HydrationLog,
  ISODate,
  MealEntry,
  MedicationEntry,
  PeriodEntry,
  Profile,
  SleepEntry,
  SymptomEntry,
} from "@/types/domain";

export interface ReportSectionOptions {
  includeCycle: boolean;
  includeSymptoms: boolean;
  includeLifestyle: boolean;
  includeHealthRecords: boolean;
  includeMedications: boolean;
  includeQuestions: boolean;
}

export interface DoctorReportModel {
  attribution: string;
  disclaimer: string;
  generatedAtIso: string;
  startDate: ISODate;
  endDate: ISODate;
  patientLabel?: string;
  diagnosisSummary?: string;
  calculatedSummaries: {
    completedCyclesInRange: number;
    cycleLengthRangeLabel: string;
    averagePeriodDurationLabel: string;
    loggedPainDays: number;
    peakPainScore: number | null;
    avgSleepHoursLabel: string;
    totalActivityMinutes: number;
    mealLoggedDays: number;
    hydrationLoggedDays: number;
  };
  periods: {
    startDate: ISODate;
    endDate?: ISODate;
    durationDays: number | null;
    cycleLengthDays: number | null;
    notes?: string;
  }[];
  heavyOrNotableBleeding: BleedingLog[];
  topSymptoms: {
    label: string;
    count: number;
    avgSeverity: number;
    duringPeriodCount: number;
  }[];
  clinicalConcerns: ClinicalConcern[];
  healthRecords: HealthRecord[];
  medications: MedicationEntry[];
  appointments: AppointmentEntry[];
  questions: ClinicianQuestion[];
  sections: ReportSectionOptions;
}

export function buildDoctorReportModel(input: {
  startDate: ISODate;
  endDate: ISODate;
  generatedAtIso?: string;
  sections: ReportSectionOptions;
  profile?: Profile;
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
}): DoctorReportModel {
  const { startDate, endDate, sections } = input;
  const inRange = (d: ISODate) => d >= startDate && d <= endDate;

  const insights = buildInsightsSummary({
    startDate,
    endDate,
    periods: input.periods,
    bleedingLogs: input.bleedingLogs,
    symptomEntries: input.symptomEntries,
    dailyCheckIns: input.dailyCheckIns,
    mealEntries: input.mealEntries,
    hydrationLogs: input.hydrationLogs,
    activityEntries: input.activityEntries,
    sleepEntries: input.sleepEntries,
  });

  const cycleHistory = computeCycleHistory(input.periods).filter((c) =>
    inRange(c.period.startDate)
  );
  const lengths = cycleHistory
    .map((c) => c.cycleLengthDays)
    .filter((n): n is number => n !== null);
  const durations = cycleHistory
    .map((c) => c.periodDurationDays)
    .filter((n): n is number => n !== null);

  const painScores = insights.dailySeries
    .map((p) => p.painScore)
    .filter((n): n is number => n !== null);

  const bleedingInRange = input.bleedingLogs
    .filter((b) => inRange(b.date) && (b.flowLevel !== "none" || b.hasCramps || (b.painScore ?? 0) >= 4))
    .sort((a, b) => a.date.localeCompare(b.date));

  const diagnosisParts: string[] = [];
  if (input.profile?.diagnosisStatus && input.profile.diagnosisStatus !== "prefer_not_to_say") {
    diagnosisParts.push(input.profile.diagnosisStatus.replaceAll("_", " "));
  }
  if (input.profile?.diagnosisDate) {
    diagnosisParts.push(`since ${input.profile.diagnosisDate}`);
  }

  return {
    attribution: BRAND.reportAttribution,
    disclaimer: CLINICAL_COPY.reportDisclaimer,
    generatedAtIso: input.generatedAtIso ?? new Date().toISOString(),
    startDate,
    endDate,
    patientLabel: input.profile?.displayName || undefined,
    diagnosisSummary: diagnosisParts.length ? diagnosisParts.join(" · ") : undefined,
    calculatedSummaries: {
      completedCyclesInRange: lengths.length,
      cycleLengthRangeLabel:
        lengths.length > 0
          ? `${Math.min(...lengths)}–${Math.max(...lengths)} days`
          : "Insufficient completed cycles in range",
      averagePeriodDurationLabel:
        durations.length > 0
          ? `${(durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1)} days`
          : "Not recorded",
      loggedPainDays: painScores.length,
      peakPainScore: painScores.length > 0 ? Math.max(...painScores) : null,
      avgSleepHoursLabel:
        insights.avgSleepHours !== null ? `${insights.avgSleepHours} hrs` : "Not recorded",
      totalActivityMinutes: insights.totalActivityMinutes,
      mealLoggedDays: insights.mealLoggedDays,
      hydrationLoggedDays: insights.hydrationLoggedDays,
    },
    periods: cycleHistory.map((c) => ({
      startDate: c.period.startDate,
      endDate: c.period.endDate,
      durationDays: c.periodDurationDays,
      cycleLengthDays: c.cycleLengthDays,
      notes: c.period.notes,
    })),
    heavyOrNotableBleeding: bleedingInRange,
    topSymptoms: insights.topSymptoms.map((s) => ({
      label: s.symptomLabel,
      count: s.count,
      avgSeverity: s.avgSeverity,
      duringPeriodCount: s.duringPeriodCount,
    })),
    clinicalConcerns: input.clinicalConcerns
      .filter((c) => inRange(c.date))
      .sort((a, b) => a.date.localeCompare(b.date)),
    healthRecords: input.healthRecords
      .filter((r) => inRange(r.date))
      .sort((a, b) => a.date.localeCompare(b.date)),
    medications: input.medications.slice().sort((a, b) => Number(b.isActive) - Number(a.isActive)),
    appointments: input.appointments
      .filter((a) => inRange(a.date))
      .sort((a, b) => a.date.localeCompare(b.date)),
    questions: input.clinicianQuestions,
    sections,
  };
}
