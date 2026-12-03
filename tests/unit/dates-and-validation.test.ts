import { describe, expect, it } from "vitest";
import {
  addDays,
  calculateSleepDurationMinutes,
  diffDays,
  enumerateDateRange,
} from "@/lib/calculations/dates";
import {
  activityEntryInputSchema,
  healthRecordInputSchema,
  periodInputSchema,
  profileInputSchema,
} from "@/lib/validation/schemas";

describe("date arithmetic (timezone/DST-safe)", () => {
  it("computes exact calendar day differences across DST boundaries", () => {
    // US spring-forward weekend (23-hour local day) must still count as 1 calendar day
    expect(diffDays("2026-03-07", "2026-03-09")).toBe(2);
    // US fall-back weekend (25-hour local day) must still count as 2 calendar days
    expect(diffDays("2026-10-31", "2026-11-02")).toBe(2);
  });

  it("adds positive and negative days accurately across leap years", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2024-02-28", 2)).toBe("2024-03-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("enumerates inclusive date ranges", () => {
    expect(enumerateDateRange("2026-04-01", "2026-04-03")).toEqual([
      "2026-04-01",
      "2026-04-02",
      "2026-04-03",
    ]);
    expect(enumerateDateRange("2026-04-05", "2026-04-03")).toEqual([]);
  });

  it("calculates overnight sleep duration accurately", () => {
    expect(calculateSleepDurationMinutes("23:15", "07:00")).toBe(465);
    expect(calculateSleepDurationMinutes("01:00", "08:30")).toBe(450);
    expect(calculateSleepDurationMinutes("invalid", "07:00")).toBeNull();
  });
});

describe("domain input validation", () => {
  it("rejects invalid calendar dates like Feb 30", () => {
    const result = periodInputSchema.safeParse({ startDate: "2026-02-30" });
    expect(result.success).toBe(false);
  });

  it("rejects period endDate earlier than startDate", () => {
    const result = periodInputSchema.safeParse({
      startDate: "2026-04-10",
      endDate: "2026-04-08",
    });
    expect(result.success).toBe(false);
  });

  it("requires customLabel when activityType is custom", () => {
    const bad = activityEntryInputSchema.safeParse({
      date: "2026-04-10",
      activityType: "custom",
      durationMinutes: 30,
    });
    expect(bad.success).toBe(false);

    const good = activityEntryInputSchema.safeParse({
      date: "2026-04-10",
      activityType: "custom",
      customLabel: "Pilates",
      durationMinutes: 45,
    });
    expect(good.success).toBe(true);
  });

  it("preserves exact string lab values without coercing", () => {
    const parsed = healthRecordInputSchema.parse({
      recordType: "blood_test",
      date: "2026-04-01",
      title: "Free Testosterone",
      value: "<0.50",
      unit: "ng/dL",
      referenceRange: "0.10 - 0.85 ng/dL",
      source: "City Clinical Lab",
    });
    expect(parsed.value).toBe("<0.50");
    expect(parsed.unit).toBe("ng/dL");
  });

  it("allows completely optional profile fields", () => {
    const parsed = profileInputSchema.parse({
      diagnosisStatus: "investigating",
      onboardingCompleted: true,
    });
    expect(parsed.displayName).toBeUndefined();
    expect(parsed.dateOfBirth).toBeUndefined();
  });
});
