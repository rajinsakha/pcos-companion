import { computeCycleHistory, isDateInAnyPeriod } from "@/lib/calculations/cycle";
import { addDays, enumerateDateRange, getTodayIsoDate } from "@/lib/calculations/dates";
import type {
  ActivityEntry,
  BleedingLog,
  DailyCheckIn,
  HydrationLog,
  ISODate,
  MealEntry,
  PeriodEntry,
  SleepEntry,
  SymptomEntry,
} from "@/types/domain";

export type InsightsRangeKey = "7d" | "30d" | "3m" | "6m" | "all";

export function resolveDateRange(
  range: InsightsRangeKey,
  allDates: ISODate[],
  today: ISODate = getTodayIsoDate()
): { startDate: ISODate; endDate: ISODate } {
  if (range === "7d") return { startDate: addDays(today, -6), endDate: today };
  if (range === "30d") return { startDate: addDays(today, -29), endDate: today };
  if (range === "3m") return { startDate: addDays(today, -89), endDate: today };
  if (range === "6m") return { startDate: addDays(today, -179), endDate: today };

  const valid = allDates.filter(Boolean).sort();
  return {
    startDate: valid[0] ?? addDays(today, -29),
    endDate: today,
  };
}

export interface DailySeriesPoint {
  date: ISODate;
  shortDate: string;
  painScore: number | null;
  sleepHours: number | null;
  activityMinutes: number | null;
  waterCount: number | null;
  symptomMaxSeverity: number | null;
}

export interface TopSymptomStat {
  symptomKey: string;
  symptomLabel: string;
  count: number;
  avgSeverity: number;
  duringPeriodCount: number;
  outsidePeriodCount: number;
}

export interface InsightsSummary {
  startDate: ISODate;
  endDate: ISODate;
  totalDaysInRange: number;
  cycleChartData: {
    startDate: ISODate;
    label: string;
    cycleLengthDays: number | null;
    periodDurationDays: number | null;
  }[];
  dailySeries: DailySeriesPoint[];
  topSymptoms: TopSymptomStat[];
  loggedPainDays: number;
  loggedSleepDays: number;
  avgSleepHours: number | null;
  totalActivityMinutes: number;
  activeMovementDays: number;
  mealLoggedDays: number;
  hydrationLoggedDays: number;
  dataGapsNote: string;
}

export function buildInsightsSummary(input: {
  startDate: ISODate;
  endDate: ISODate;
  periods: PeriodEntry[];
  bleedingLogs: BleedingLog[];
  symptomEntries: SymptomEntry[];
  dailyCheckIns: DailyCheckIn[];
  mealEntries: MealEntry[];
  hydrationLogs: HydrationLog[];
  activityEntries: ActivityEntry[];
  sleepEntries: SleepEntry[];
}): InsightsSummary {
  const { startDate, endDate } = input;
  const inRange = (d: ISODate) => d >= startDate && d <= endDate;

  const history = computeCycleHistory(input.periods);
  const cycleChartData = history
    .filter((h) => inRange(h.period.startDate))
    .map((h) => ({
      startDate: h.period.startDate,
      label: h.period.startDate.slice(5),
      cycleLengthDays: h.cycleLengthDays,
      periodDurationDays: h.periodDurationDays,
    }));

  const bleedingInRange = input.bleedingLogs.filter((b) => inRange(b.date));
  const checkInsInRange = input.dailyCheckIns.filter((c) => inRange(c.date));
  const symptomsInRange = input.symptomEntries.filter((s) => inRange(s.date));
  const mealsInRange = input.mealEntries.filter((m) => inRange(m.date));
  const hydrationInRange = input.hydrationLogs.filter((h) => inRange(h.date));
  const activityInRange = input.activityEntries.filter((a) => inRange(a.date));
  const sleepInRange = input.sleepEntries.filter((s) => inRange(s.date));

  const bleedingMap = new Map(bleedingInRange.map((b) => [b.date, b]));
  const checkInMap = new Map(checkInsInRange.map((c) => [c.date, c]));
  const sleepMap = new Map(sleepInRange.map((s) => [s.date, s]));
  const hydrationMap = new Map(hydrationInRange.map((h) => [h.date, h]));

  const activityByDate = new Map<ISODate, number>();
  for (const a of activityInRange) {
    activityByDate.set(a.date, (activityByDate.get(a.date) ?? 0) + a.durationMinutes);
  }

  const symptomMaxByDate = new Map<ISODate, number>();
  for (const s of symptomsInRange) {
    const prev = symptomMaxByDate.get(s.date) ?? 0;
    if (s.severity > prev) symptomMaxByDate.set(s.date, s.severity);
  }

  // Cap daily chart resolution cleanly for very long ranges while keeping every calendar day for <= 180d
  const allRangeDays = enumerateDateRange(startDate, endDate);
  const datesToPlot =
    allRangeDays.length > 185 ? allRangeDays.slice(-180) : allRangeDays;

  const dailySeries: DailySeriesPoint[] = datesToPlot.map((d) => {
    const bleedPain = bleedingMap.get(d)?.painScore;
    const checkInPain = checkInMap.get(d)?.painScore;
    const painScore =
      bleedPain !== undefined && checkInPain !== undefined
        ? Math.max(bleedPain, checkInPain)
        : (bleedPain ?? checkInPain ?? null);

    const sleepMins = sleepMap.get(d)?.durationMinutes;
    const sleepHours =
      sleepMins !== undefined ? Math.round((sleepMins / 60) * 10) / 10 : null;

    const activityMinutes = activityByDate.has(d)
      ? (activityByDate.get(d) ?? null)
      : null;

    const waterCount = hydrationMap.has(d)
      ? (hydrationMap.get(d)?.waterCount ?? null)
      : null;

    const symptomMaxSeverity = symptomMaxByDate.get(d) ?? null;

    return {
      date: d,
      shortDate: d.slice(5),
      painScore,
      sleepHours,
      activityMinutes,
      waterCount,
      symptomMaxSeverity,
    };
  });

  // Symptom frequencies + factual co-occurrence with recorded period dates
  const symStatsMap = new Map<
    string,
    {
      label: string;
      count: number;
      severitySum: number;
      duringPeriodCount: number;
      outsidePeriodCount: number;
    }
  >();

  for (const s of symptomsInRange) {
    const cur = symStatsMap.get(s.symptomKey) ?? {
      label: s.symptomLabel,
      count: 0,
      severitySum: 0,
      duringPeriodCount: 0,
      outsidePeriodCount: 0,
    };
    cur.count += 1;
    cur.severitySum += s.severity;
    if (
      s.cycleContext === "during_period" ||
      isDateInAnyPeriod(s.date, input.periods)
    ) {
      cur.duringPeriodCount += 1;
    } else {
      cur.outsidePeriodCount += 1;
    }
    symStatsMap.set(s.symptomKey, cur);
  }

  const topSymptoms: TopSymptomStat[] = Array.from(symStatsMap.entries())
    .map(([symptomKey, val]) => ({
      symptomKey,
      symptomLabel: val.label,
      count: val.count,
      avgSeverity: Math.round((val.severitySum / val.count) * 10) / 10,
      duringPeriodCount: val.duringPeriodCount,
      outsidePeriodCount: val.outsidePeriodCount,
    }))
    .sort((a, b) => b.count - a.count || b.avgSeverity - a.avgSeverity)
    .slice(0, 10);

  const loggedPainDays = dailySeries.filter((p) => p.painScore !== null).length;
  const loggedSleepEntries = sleepInRange.filter(
    (s) => s.durationMinutes !== undefined
  );
  const avgSleepHours =
    loggedSleepEntries.length > 0
      ? Math.round(
          (loggedSleepEntries.reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0) /
            loggedSleepEntries.length /
            60) *
            10
        ) / 10
      : null;

  const totalActivityMinutes = activityInRange.reduce(
    (sum, a) => sum + a.durationMinutes,
    0
  );
  const activeMovementDays = new Set(activityInRange.map((a) => a.date)).size;
  const mealLoggedDays = new Set(mealsInRange.map((m) => m.date)).size;
  const hydrationLoggedDays = hydrationInRange.filter((h) => h.waterCount > 0).length;

  const dataGapsNote = `Showing ${allRangeDays.length} calendar days (${startDate} to ${endDate}). Unlogged days appear as gaps—missing entries are never filled in or guessed.`;

  return {
    startDate,
    endDate,
    totalDaysInRange: allRangeDays.length,
    cycleChartData,
    dailySeries,
    topSymptoms,
    loggedPainDays,
    loggedSleepDays: loggedSleepEntries.length,
    avgSleepHours,
    totalActivityMinutes,
    activeMovementDays,
    mealLoggedDays,
    hydrationLoggedDays,
    dataGapsNote,
  };
}
