import { describe, expect, it } from "vitest";
import { computeCycleHistory, computeCycleSnapshot } from "@/lib/calculations/cycle";
import { evaluateSafetyAlerts } from "@/lib/safety/rules";
import type { BleedingLog, ClinicalConcern, PeriodEntry, SymptomEntry } from "@/types/domain";

const ts = "2026-04-01T00:00:00.000Z";

function makePeriod(id: string, startDate: string, endDate?: string): PeriodEntry {
  return { id, startDate, endDate, createdAt: ts, updatedAt: ts };
}

describe("cycle calculations (PCOS-honest rules)", () => {
  it("computes cycle lengths strictly from Day 1 to Day 1 without filling missing periods", () => {
    const periods = [
      makePeriod("1", "2026-01-01", "2026-01-05"),
      makePeriod("2", "2026-02-05", "2026-02-09"), // 35 days
      makePeriod("3", "2026-04-16", "2026-04-21"), // 70 days (never split into two 35d cycles!)
    ];
    const history = computeCycleHistory(periods);
    expect(history[0].periodDurationDays).toBe(5);
    expect(history[0].cycleLengthDays).toBe(35);
    expect(history[1].cycleLengthDays).toBe(70);
    expect(history[2].cycleLengthDays).toBeNull();
  });

  it("refuses to guess when fewer than 3 completed cycles exist", () => {
    const periods = [
      makePeriod("1", "2026-02-01", "2026-02-05"),
      makePeriod("2", "2026-03-05", "2026-03-09"),
    ];
    const snap = computeCycleSnapshot(periods, "2026-03-20", true);
    expect(snap.currentCycleDay).toBe(16);
    expect(snap.estimate.status).toBe("insufficient_data");
  });

  it("shows a transparent range when 3+ consistent cycles exist and respects hide toggle", () => {
    const periods = [
      makePeriod("1", "2025-11-01", "2025-11-05"),
      makePeriod("2", "2025-12-03", "2025-12-07"), // 32d
      makePeriod("3", "2026-01-06", "2026-01-10"), // 34d
      makePeriod("4", "2026-02-05", "2026-02-09"), // 30d
    ];
    const snap = computeCycleSnapshot(periods, "2026-02-20", true);
    expect(snap.estimate.status).toBe("available");
    expect(snap.estimate.minCycleDays).toBe(30);
    expect(snap.estimate.maxCycleDays).toBe(34);
    expect(snap.estimate.windowStart).toBe("2026-03-07");
    expect(snap.estimate.windowEnd).toBe("2026-03-11");

    const hiddenSnap = computeCycleSnapshot(periods, "2026-02-20", false);
    expect(hiddenSnap.estimate.status).toBe("hidden");
  });

  it("flags widely irregular cycles as too_irregular instead of fabricating a tight estimate", () => {
    const periods = [
      makePeriod("1", "2025-09-01"),
      makePeriod("2", "2025-09-29"), // 28d
      makePeriod("3", "2025-11-28"), // 60d
      makePeriod("4", "2026-01-02"), // 35d
    ];
    const snap = computeCycleSnapshot(periods, "2026-01-20", true);
    expect(snap.estimate.status).toBe("too_irregular");
  });

  it("flags a 90+ day gap without a period", () => {
    const periods = [makePeriod("1", "2026-01-01", "2026-01-05")];
    const snap = computeCycleSnapshot(periods, "2026-04-05", true);
    expect(snap.isProlongedGap90Days).toBe(true);
    expect(snap.daysSinceLastPeriodStart).toBe(94);
  });
});

describe("medical safety rules engine (Page 9)", () => {
  it("triggers urgent alert for bleeding with systemic symptoms", () => {
    const bleedingLogs: BleedingLog[] = [
      {
        id: "b1",
        date: "2026-04-10",
        flowLevel: "heavy",
        isSpotting: false,
        padChangeUnder2Hours: false,
        disruptsDailyLife: false,
        hasCramps: true,
        createdAt: ts,
        updatedAt: ts,
      },
    ];
    const symptomEntries: SymptomEntry[] = [
      {
        id: "s1",
        date: "2026-04-10",
        category: "general_wellbeing",
        symptomKey: "dizziness_or_fainting",
        symptomLabel: "Dizziness or fainting",
        severity: 4,
        createdAt: ts,
        updatedAt: ts,
      },
    ];
    const alerts = evaluateSafetyAlerts({
      periods: [],
      bleedingLogs,
      symptomEntries,
      clinicalConcerns: [],
      today: "2026-04-11",
    });
    expect(alerts.some((a) => a.id === "urgent-bleeding-systemic")).toBe(true);
  });

  it("triggers urgent alert for sudden severe pelvic pain", () => {
    const alerts = evaluateSafetyAlerts({
      periods: [],
      bleedingLogs: [],
      symptomEntries: [
        {
          id: "s2",
          date: "2026-04-11",
          category: "menstrual",
          symptomKey: "pelvic_pain",
          symptomLabel: "Pelvic pain",
          severity: 5,
          isSuddenSevere: true,
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      clinicalConcerns: [],
      today: "2026-04-11",
    });
    expect(alerts.some((a) => a.id === "urgent-sudden-severe-pain")).toBe(true);
  });

  it("triggers heavy bleeding review and 90-day gap + abdominal concern alerts", () => {
    const concerns: ClinicalConcern[] = [
      {
        id: "c1",
        date: "2026-04-08",
        concernType: "abdominal_lump_or_swelling",
        notes: "New persistent lower abdominal swelling",
        discussedWithClinician: false,
        createdAt: ts,
        updatedAt: ts,
      },
    ];
    const alerts = evaluateSafetyAlerts({
      periods: [makePeriod("p1", "2026-01-01", "2026-01-05")],
      bleedingLogs: [
        {
          id: "b2",
          date: "2026-04-10",
          flowLevel: "very_heavy",
          isSpotting: false,
          padChangeUnder2Hours: true,
          disruptsDailyLife: true,
          hasCramps: false,
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      symptomEntries: [],
      clinicalConcerns: concerns,
      today: "2026-04-11",
    });
    const ids = alerts.map((a) => a.id);
    expect(ids).toContain("heavy-bleeding-review");
    expect(ids).toContain("abdominal-concern-reminder");
    expect(ids).toContain("prolonged-cycle-gap-90");
  });
});
