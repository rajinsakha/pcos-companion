import { describe, expect, it } from "vitest";
import { BRAND } from "@/config/brand";
import { buildDoctorReportModel } from "@/lib/pdf/report-data";

const ts = "2026-04-10T00:00:00.000Z";

describe("doctor visit PDF report data assembler", () => {
  it("filters entries strictly to the chosen date range and attaches attribution", () => {
    const model = buildDoctorReportModel({
      startDate: "2026-03-01",
      endDate: "2026-04-10",
      generatedAtIso: "2026-04-10T10:00:00.000Z",
      sections: {
        includeCycle: true,
        includeSymptoms: true,
        includeLifestyle: true,
        includeHealthRecords: true,
        includeMedications: true,
        includeQuestions: true,
      },
      profile: {
        id: "p",
        displayName: "Maya",
        diagnosisStatus: "diagnosed",
        diagnosisDate: "2024-06-15",
        onboardingCompleted: true,
        createdAt: ts,
        updatedAt: ts,
      },
      periods: [
        { id: "old", startDate: "2025-12-01", endDate: "2025-12-05", createdAt: ts, updatedAt: ts },
        { id: "in1", startDate: "2026-03-02", endDate: "2026-03-06", createdAt: ts, updatedAt: ts },
        { id: "in2", startDate: "2026-04-04", endDate: "2026-04-08", createdAt: ts, updatedAt: ts },
      ],
      bleedingLogs: [],
      symptomEntries: [
        {
          id: "s1",
          date: "2026-03-03",
          category: "menstrual",
          symptomKey: "cramps",
          symptomLabel: "Cramps",
          severity: 4,
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      clinicalConcerns: [],
      dailyCheckIns: [],
      mealEntries: [],
      hydrationLogs: [],
      activityEntries: [],
      sleepEntries: [],
      healthRecords: [
        {
          id: "h1",
          recordType: "blood_test",
          date: "2026-03-15",
          title: "HbA1c",
          value: "5.3",
          unit: "%",
          referenceRange: "4.0 - 5.6%",
          source: "Central Lab",
          createdAt: ts,
          updatedAt: ts,
        },
        {
          id: "h-out",
          recordType: "blood_test",
          date: "2025-01-10",
          title: "Old Test",
          value: "1.0",
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      medications: [],
      appointments: [],
      clinicianQuestions: [
        {
          id: "q1",
          question: "Should we recheck ferritin?",
          isAnswered: false,
          createdAt: ts,
          updatedAt: ts,
        },
      ],
    });

    expect(model.attribution).toBe(BRAND.reportAttribution);
    expect(model.periods).toHaveLength(2);
    expect(model.calculatedSummaries.cycleLengthRangeLabel).toBe("33–33 days");
    expect(model.healthRecords).toHaveLength(1);
    expect(model.healthRecords[0].value).toBe("5.3");
    expect(model.questions).toHaveLength(1);
  });
});
