import { SAFETY_PROMPTS } from "@/constants/clinical-copy";
import { computeCycleSnapshot, isDateInAnyPeriod } from "@/lib/calculations/cycle";
import { diffDays, getTodayIsoDate } from "@/lib/calculations/dates";
import type {
  BleedingLog,
  ClinicalConcern,
  ISODate,
  PeriodEntry,
  SymptomEntry,
} from "@/types/domain";

export type SafetyAlertSeverity = "urgent" | "review" | "info";

export interface SafetyAlert {
  id: string;
  severity: SafetyAlertSeverity;
  title: string;
  body: string;
  triggerDetail: string;
  citations: readonly number[];
}

const SYSTEMIC_RED_FLAG_KEYS = new Set([
  "dizziness_or_fainting",
  "marked_weakness",
  "breathlessness_or_chest",
]);

const RECENT_WINDOW_DAYS = 14;

export function evaluateSafetyAlerts(input: {
  periods: PeriodEntry[];
  bleedingLogs: BleedingLog[];
  symptomEntries: SymptomEntry[];
  clinicalConcerns: ClinicalConcern[];
  today?: ISODate;
}): SafetyAlert[] {
  const today = input.today ?? getTodayIsoDate();
  const alerts: SafetyAlert[] = [];

  const recentBleeding = input.bleedingLogs.filter(
    (log) =>
      log.flowLevel !== "none" &&
      diffDays(log.date, today) >= 0 &&
      diffDays(log.date, today) <= RECENT_WINDOW_DAYS
  );

  const recentSymptoms = input.symptomEntries.filter(
    (s) =>
      diffDays(s.date, today) >= 0 && diffDays(s.date, today) <= RECENT_WINDOW_DAYS
  );

  // 1. URGENT: Bleeding + dizziness/fainting/marked weakness/breathlessness/chest symptoms
  const systemicRedFlags = recentSymptoms.filter((s) =>
    SYSTEMIC_RED_FLAG_KEYS.has(s.symptomKey)
  );
  const bleedingWithSystemic = systemicRedFlags.some((sym) =>
    recentBleeding.some((b) => Math.abs(diffDays(sym.date, b.date)) <= 1)
  );
  const explicitSystemicConcern = input.clinicalConcerns.some(
    (c) =>
      c.concernType === "bleeding_with_systemic_symptoms" &&
      !c.discussedWithClinician &&
      diffDays(c.date, today) <= RECENT_WINDOW_DAYS
  );

  if (bleedingWithSystemic || explicitSystemicConcern) {
    alerts.push({
      ...SAFETY_PROMPTS.urgentBleedingWithSystemic,
      triggerDetail:
        "Logged bleeding alongside dizziness, fainting, marked weakness, breathlessness, or chest symptoms.",
    });
  }

  // 2. URGENT: Sudden severe pelvic or abdominal pain
  const suddenSeverePain = recentSymptoms.find(
    (s) =>
      s.isSuddenSevere === true &&
      (s.symptomKey === "pelvic_pain" ||
        s.symptomKey === "abdominal_discomfort" ||
        s.symptomKey === "cramps" ||
        s.category === "menstrual" ||
        s.category === "abdominal_digestive")
  );
  if (suddenSeverePain) {
    alerts.push({
      ...SAFETY_PROMPTS.urgentSuddenSeverePain,
      triggerDetail: `Logged sudden severe "${suddenSeverePain.symptomLabel}" on ${suddenSeverePain.date}.`,
    });
  }

  // 3. REVIEW: Very heavy bleeding criteria (pad/tampon every 1-2h, >7 days, or disrupts daily life)
  const heavyWarningLog = recentBleeding.find(
    (b) =>
      b.padChangeUnder2Hours ||
      b.disruptsDailyLife ||
      b.flowLevel === "very_heavy"
  );
  const longPeriodOver7Days = input.periods.find((p) => {
    const end = p.endDate ?? (diffDays(p.startDate, today) <= 14 ? today : undefined);
    if (!end) return false;
    const duration = diffDays(p.startDate, end) + 1;
    return duration > 7 && diffDays(end, today) <= 30;
  });

  if (heavyWarningLog || longPeriodOver7Days) {
    const reasons: string[] = [];
    if (heavyWarningLog?.padChangeUnder2Hours) {
      reasons.push("changing a pad or tampon every 1–2 hours");
    }
    if (heavyWarningLog?.disruptsDailyLife) {
      reasons.push("flow disrupting daily life");
    }
    if (heavyWarningLog?.flowLevel === "very_heavy" && reasons.length === 0) {
      reasons.push("very heavy flow logged");
    }
    if (longPeriodOver7Days) {
      reasons.push("bleeding lasting over 7 days");
    }
    alerts.push({
      ...SAFETY_PROMPTS.heavyBleedingReview,
      triggerDetail: `Triggered by recent log: ${reasons.join(", ")}.`,
    });
  }

  // 4. REVIEW: Persistent severe cramps (pain >= 7 on >=3 recent days) or intermenstrual bleeding
  const severePainDays = new Set<ISODate>();
  for (const b of recentBleeding) {
    if ((b.painScore ?? 0) >= 7) severePainDays.add(b.date);
  }
  for (const s of recentSymptoms) {
    if (
      (s.symptomKey === "cramps" || s.symptomKey === "pelvic_pain") &&
      s.severity >= 4
    ) {
      severePainDays.add(s.date);
    }
  }

  const intermenstrualBleeding =
    input.periods.length > 0
      ? recentBleeding.filter(
          (b) =>
            (b.flowLevel !== "none" || b.isSpotting) &&
            !isDateInAnyPeriod(b.date, input.periods)
        )
      : [];

  if (severePainDays.size >= 3 || intermenstrualBleeding.length >= 2) {
    const detail =
      severePainDays.size >= 3
        ? `Severe cramps or pelvic pain logged on ${severePainDays.size} recent days.`
        : `Bleeding or spotting outside recorded period dates logged on ${intermenstrualBleeding.length} recent days.`;
    alerts.push({
      ...SAFETY_PROMPTS.persistentPainOrIntermenstrual,
      triggerDetail: detail,
    });
  }

  // 5. REVIEW: Abdominal lump / persistent swelling / new abdominal enlargement (NOT a PCOS symptom)
  const unresolvedAbdominalConcern = input.clinicalConcerns.find(
    (c) => c.concernType === "abdominal_lump_or_swelling" && !c.discussedWithClinician
  );
  if (unresolvedAbdominalConcern) {
    alerts.push({
      ...SAFETY_PROMPTS.abdominalConcernReminder,
      triggerDetail: `Recorded on ${unresolvedAbdominalConcern.date} as a clinician discussion item.`,
    });
  }

  // 6. INFO: ~90+ days without a recorded period
  const snapshot = computeCycleSnapshot(input.periods, today, false);
  if (snapshot.isProlongedGap90Days && snapshot.daysSinceLastPeriodStart !== null) {
    alerts.push({
      ...SAFETY_PROMPTS.prolongedCycleGap90Days,
      triggerDetail: `${snapshot.daysSinceLastPeriodStart} days since your last recorded period start (${snapshot.latestPeriod?.startDate}).`,
    });
  }

  return alerts;
}
