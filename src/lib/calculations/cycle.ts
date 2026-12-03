import { addDays, diffDays, getTodayIsoDate } from "@/lib/calculations/dates";
import type { ISODate, PeriodEntry } from "@/types/domain";

export interface ComputedCycleRecord {
  period: PeriodEntry;
  /** Inclusive period bleeding length in days, only if endDate is recorded. */
  periodDurationDays: number | null;
  /** Days from this period's startDate to the NEXT recorded period's startDate. Never interpolated. */
  cycleLengthDays: number | null;
}

export interface CycleEstimate {
  status:
    | "hidden"
    | "insufficient_data"
    | "too_irregular"
    | "available";
  windowStart?: ISODate;
  windowEnd?: ISODate;
  minCycleDays?: number;
  maxCycleDays?: number;
  sampleCount: number;
  excludedLongGaps: number;
  explanation: string;
}

export interface CycleSnapshot {
  hasRecordedPeriods: boolean;
  latestPeriod: PeriodEntry | null;
  isOnPeriodToday: boolean;
  /** 1-based day since latest recorded period startDate; null if no period or startDate is in the future. */
  currentCycleDay: number | null;
  daysSinceLastPeriodStart: number | null;
  isProlongedGap90Days: boolean;
  averagePeriodDurationDays: number | null;
  typicalCycleLengthRange: { min: number; max: number } | null;
  completedCyclesCount: number;
  estimate: CycleEstimate;
}

const MIN_CYCLES_FOR_ESTIMATE = 3;
const MAX_RECENT_CYCLES_SAMPLE = 6;
const PROLONGED_GAP_DAYS = 90;
const MAX_PREDICTABLE_SPREAD_DAYS = 21;

export function sortPeriodsAscending(periods: PeriodEntry[]): PeriodEntry[] {
  return [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function computeCycleHistory(periods: PeriodEntry[]): ComputedCycleRecord[] {
  const sorted = sortPeriodsAscending(periods);
  return sorted.map((period, idx) => {
    const periodDurationDays = period.endDate
      ? diffDays(period.startDate, period.endDate) + 1
      : null;

    const nextPeriod = sorted[idx + 1];
    const cycleLengthDays = nextPeriod
      ? diffDays(period.startDate, nextPeriod.startDate)
      : null;

    return {
      period,
      periodDurationDays:
        periodDurationDays !== null && periodDurationDays > 0
          ? periodDurationDays
          : null,
      cycleLengthDays:
        cycleLengthDays !== null && cycleLengthDays > 0 ? cycleLengthDays : null,
    };
  });
}

export function isDateWithinPeriod(date: ISODate, period: PeriodEntry): boolean {
  if (period.endDate) {
    return date >= period.startDate && date <= period.endDate;
  }
  return date === period.startDate;
}

export function isDateInAnyPeriod(date: ISODate, periods: PeriodEntry[]): boolean {
  return periods.some((p) => isDateWithinPeriod(date, p));
}

export function computeCycleSnapshot(
  periods: PeriodEntry[],
  today: ISODate = getTodayIsoDate(),
  showPredictions = true
): CycleSnapshot {
  const history = computeCycleHistory(periods);
  if (history.length === 0) {
    return {
      hasRecordedPeriods: false,
      latestPeriod: null,
      isOnPeriodToday: false,
      currentCycleDay: null,
      daysSinceLastPeriodStart: null,
      isProlongedGap90Days: false,
      averagePeriodDurationDays: null,
      typicalCycleLengthRange: null,
      completedCyclesCount: 0,
      estimate: {
        status: showPredictions ? "insufficient_data" : "hidden",
        sampleCount: 0,
        excludedLongGaps: 0,
        explanation: showPredictions
          ? "Record at least 3 completed cycles (4 period start dates) to see an estimated next-period range."
          : "Cycle estimates are hidden in your Settings.",
      },
    };
  }

  // Consider latest period that started on or before today (fall back to latest overall)
  const pastOrCurrent = history.filter((h) => h.period.startDate <= today);
  const latest =
    pastOrCurrent[pastOrCurrent.length - 1]?.period ??
    history[history.length - 1].period;

  const daysSinceStart = diffDays(latest.startDate, today);
  const currentCycleDay = daysSinceStart >= 0 ? daysSinceStart + 1 : null;

  const isOnPeriodToday = history.some(({ period }) => {
    if (period.endDate) {
      return today >= period.startDate && today <= period.endDate;
    }
    // Ongoing period started within last 10 days with no endDate yet
    const elapsed = diffDays(period.startDate, today);
    return elapsed >= 0 && elapsed <= 10;
  });

  const isProlongedGap90Days =
    !isOnPeriodToday && daysSinceStart >= PROLONGED_GAP_DAYS;

  const recordedDurations = history
    .map((h) => h.periodDurationDays)
    .filter((d): d is number => d !== null);
  const averagePeriodDurationDays =
    recordedDurations.length > 0
      ? Math.round(
          (recordedDurations.reduce((sum, n) => sum + n, 0) /
            recordedDurations.length) *
            10
        ) / 10
      : null;

  const allCompletedLengths = history
    .map((h) => h.cycleLengthDays)
    .filter((n): n is number => n !== null);

  const recentLengths = allCompletedLengths.slice(-MAX_RECENT_CYCLES_SAMPLE);
  const nonOutlierLengths = recentLengths.filter((len) => len <= PROLONGED_GAP_DAYS);
  const excludedLongGaps = recentLengths.length - nonOutlierLengths.length;

  const typicalCycleLengthRange =
    nonOutlierLengths.length > 0
      ? {
          min: Math.min(...nonOutlierLengths),
          max: Math.max(...nonOutlierLengths),
        }
      : allCompletedLengths.length > 0
        ? {
            min: Math.min(...allCompletedLengths),
            max: Math.max(...allCompletedLengths),
          }
        : null;

  let estimate: CycleEstimate;

  if (!showPredictions) {
    estimate = {
      status: "hidden",
      sampleCount: nonOutlierLengths.length,
      excludedLongGaps,
      explanation: "Cycle estimates are hidden in your Settings.",
    };
  } else if (nonOutlierLengths.length < MIN_CYCLES_FOR_ESTIMATE) {
    estimate = {
      status: "insufficient_data",
      sampleCount: nonOutlierLengths.length,
      excludedLongGaps,
      explanation:
        excludedLongGaps > 0
          ? `At least ${MIN_CYCLES_FOR_ESTIMATE} completed cycles (under 90 days) are needed before showing a range. ${excludedLongGaps} prolonged gap(s) were not averaged into an estimate.`
          : `Record at least ${MIN_CYCLES_FOR_ESTIMATE} completed cycles to see an estimated next-period range. Currently ${nonOutlierLengths.length} recorded.`,
    };
  } else {
    const minCycleDays = Math.min(...nonOutlierLengths);
    const maxCycleDays = Math.max(...nonOutlierLengths);
    const spread = maxCycleDays - minCycleDays;

    if (spread > MAX_PREDICTABLE_SPREAD_DAYS) {
      estimate = {
        status: "too_irregular",
        minCycleDays,
        maxCycleDays,
        sampleCount: nonOutlierLengths.length,
        excludedLongGaps,
        explanation: `Your last ${nonOutlierLengths.length} cycles ranged from ${minCycleDays} to ${maxCycleDays} days. Because your cycles vary widely, an estimate window would not be reliable.`,
      };
    } else {
      const windowStart = addDays(latest.startDate, minCycleDays);
      const windowEnd = addDays(latest.startDate, maxCycleDays);
      const outlierNote =
        excludedLongGaps > 0
          ? ` (${excludedLongGaps} prolonged 90+ day gap excluded from the window.)`
          : "";

      estimate = {
        status: "available",
        windowStart,
        windowEnd,
        minCycleDays,
        maxCycleDays,
        sampleCount: nonOutlierLengths.length,
        excludedLongGaps,
        explanation: `Derived from the shortest (${minCycleDays}d) and longest (${maxCycleDays}d) of your last ${nonOutlierLengths.length} recorded cycles.${outlierNote} This is an estimate only—not confirmation of ovulation, fertility, or pregnancy status.`,
      };
    }
  }

  return {
    hasRecordedPeriods: true,
    latestPeriod: latest,
    isOnPeriodToday,
    currentCycleDay,
    daysSinceLastPeriodStart: daysSinceStart >= 0 ? daysSinceStart : null,
    isProlongedGap90Days,
    averagePeriodDurationDays,
    typicalCycleLengthRange,
    completedCyclesCount: allCompletedLengths.length,
    estimate,
  };
}
