import { describe, expect, it } from "vitest";
import { buildInsightsSummary, resolveDateRange } from "@/lib/calculations/insights";
import type { PeriodEntry, SleepEntry, SymptomEntry } from "@/types/domain";

const ts = "2026-04-10T00:00:00.000Z";

describe("insights aggregation (gap preservation & non-causal summaries)", () => {
  it("preserves explicit null gaps on unlogged days instead of filling zeroes", () => {
    const sleepEntries: SleepEntry[] = [
      { id: "s1", date: "2026-04-01", durationMinutes: 480, createdAt: ts, updatedAt: ts },
      { id: "s2", date: "2026-04-03", durationMinutes: 420, createdAt: ts, updatedAt: ts },
    ];
    const summary = buildInsightsSummary({
      startDate: "2026-04-01",
      endDate: "2026-04-03",
      periods: [],
      bleedingLogs: [],
      symptomEntries: [],
      dailyCheckIns: [],
      mealEntries: [],
      hydrationLogs: [],
      activityEntries: [],
      sleepEntries,
    });

    expect(summary.dailySeries).toHaveLength(3);
    expect(summary.dailySeries[0].sleepHours).toBe(8);
    expect(summary.dailySeries[1].sleepHours).toBeNull(); // gap preserved!
    expect(summary.dailySeries[2].sleepHours).toBe(7);
    expect(summary.avgSleepHours).toBe(7.5);
  });

  it("ranks most-recorded symptoms and counts period co-occurrence factually", () => {
    const periods: PeriodEntry[] = [
      { id: "p1", startDate: "2026-04-01", endDate: "2026-04-05", createdAt: ts, updatedAt: ts },
    ];
    const symptomEntries: SymptomEntry[] = [
      {
        id: "1",
        date: "2026-04-02",
        category: "menstrual",
        symptomKey: "cramps",
        symptomLabel: "Cramps",
        severity: 4,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: "2",
        date: "2026-04-03",
        category: "menstrual",
        symptomKey: "cramps",
        symptomLabel: "Cramps",
        severity: 2,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: "3",
        date: "2026-04-08",
        category: "general_wellbeing",
        symptomKey: "fatigue",
        symptomLabel: "Fatigue",
        severity: 3,
        createdAt: ts,
        updatedAt: ts,
      },
    ];

    const summary = buildInsightsSummary({
      startDate: "2026-04-01",
      endDate: "2026-04-10",
      periods,
      bleedingLogs: [],
      symptomEntries,
      dailyCheckIns: [],
      mealEntries: [],
      hydrationLogs: [],
      activityEntries: [],
      sleepEntries: [],
    });

    expect(summary.topSymptoms[0]).toMatchObject({
      symptomKey: "cramps",
      count: 2,
      avgSeverity: 3,
      duringPeriodCount: 2,
      outsidePeriodCount: 0,
    });
    expect(summary.topSymptoms[1]).toMatchObject({
      symptomKey: "fatigue",
      count: 1,
      outsidePeriodCount: 1,
    });
  });

  it("resolves standard date ranges accurately", () => {
    expect(resolveDateRange("7d", [], "2026-04-10")).toEqual({
      startDate: "2026-04-04",
      endDate: "2026-04-10",
    });
    expect(resolveDateRange("all", ["2025-11-15", "2026-03-01"], "2026-04-10")).toEqual({
      startDate: "2025-11-15",
      endDate: "2026-04-10",
    });
  });
});
