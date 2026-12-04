"use client";

import { Document, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import { BRAND } from "@/config/brand";
import type { DoctorReportModel } from "@/lib/pdf/report-data";

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 44,
    paddingHorizontal: 38,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: "#302B35",
    lineHeight: 1.45,
  },
  header: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#6E4E83",
    paddingBottom: 10,
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#6E4E83",
    marginBottom: 3,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8.5,
    color: "#5E5663",
    marginTop: 2,
  },
  disclaimerBox: {
    backgroundColor: "#F3EEF6",
    borderRadius: 6,
    padding: 8,
    marginBottom: 14,
    fontSize: 8.5,
    color: "#302B35",
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#6E4E83",
    borderBottomWidth: 0.75,
    borderBottomColor: "#E9E2EC",
    paddingBottom: 3,
    marginBottom: 6,
  },
  tag: {
    fontSize: 7.5,
    color: "#5E5663",
    marginBottom: 5,
    fontFamily: "Helvetica-Oblique",
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryCell: {
    width: "48%",
    backgroundColor: "#FAF8F5",
    borderWidth: 0.75,
    borderColor: "#E9E2EC",
    borderRadius: 5,
    padding: 7,
  },
  summaryLabel: {
    fontSize: 8,
    color: "#5E5663",
  },
  summaryVal: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#302B35",
    marginTop: 2,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E9E2EC",
    paddingVertical: 4,
    gap: 8,
  },
  rowHeader: {
    flexDirection: "row",
    backgroundColor: "#F3EEF6",
    paddingVertical: 4,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
    gap: 8,
  },
  colDate: { width: "22%" },
  colMain: { width: "44%" },
  colMeta: { width: "34%" },
  bullet: {
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 38,
    right: 38,
    borderTopWidth: 0.5,
    borderTopColor: "#E9E2EC",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#5E5663",
  },
});

export function DoctorVisitPdfDocument({ model }: { model: DoctorReportModel }) {
  const generatedDate = model.generatedAtIso.slice(0, 10);

  return (
    <Document title={`${BRAND.name} Doctor Visit Summary (${model.startDate} to ${model.endDate})`}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Clinician Visit Health Summary</Text>
          <View style={styles.metaRow}>
            <Text>{model.attribution}</Text>
            <Text>Generated: {generatedDate}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text>
              Reporting period: {model.startDate} to {model.endDate}
            </Text>
            {model.patientLabel ? <Text>Name: {model.patientLabel}</Text> : <Text />}
          </View>
          {model.diagnosisSummary ? (
            <View style={styles.metaRow}>
              <Text>User-noted status: {model.diagnosisSummary}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.disclaimerBox}>
          <Text>{model.disclaimer}</Text>
        </View>

        {/* Calculated Summaries */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Calculated Summaries</Text>
          <Text style={styles.tag}>
            Calculated automatically from user-entered logs within the selected date range.
          </Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>Recorded cycle length range</Text>
              <Text style={styles.summaryVal}>
                {model.calculatedSummaries.cycleLengthRangeLabel}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>Average period duration</Text>
              <Text style={styles.summaryVal}>
                {model.calculatedSummaries.averagePeriodDurationLabel}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>Pain logs (0–10 scale)</Text>
              <Text style={styles.summaryVal}>
                {model.calculatedSummaries.loggedPainDays} days
                {model.calculatedSummaries.peakPainScore !== null
                  ? ` · Peak ${model.calculatedSummaries.peakPainScore}/10`
                  : ""}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>Lifestyle logs in range</Text>
              <Text style={styles.summaryVal}>
                Sleep avg {model.calculatedSummaries.avgSleepHoursLabel} ·{" "}
                {model.calculatedSummaries.totalActivityMinutes}m movement
              </Text>
            </View>
          </View>
        </View>

        {/* Cycle History */}
        {model.sections.includeCycle ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Menstrual Cycle &amp; Bleeding History</Text>
            <Text style={styles.tag}>User-entered dates and daily bleeding records.</Text>
            {model.periods.length === 0 ? (
              <Text>No periods recorded in this date range.</Text>
            ) : (
              <>
                <View style={styles.rowHeader}>
                  <Text style={styles.colDate}>Period dates</Text>
                  <Text style={styles.colMain}>Duration &amp; cycle length</Text>
                  <Text style={styles.colMeta}>Notes</Text>
                </View>
                {model.periods.map((p, idx) => (
                  <View key={`${p.startDate}-${idx}`} style={styles.row}>
                    <Text style={styles.colDate}>
                      {p.startDate}
                      {p.endDate ? ` to ${p.endDate}` : " (ongoing)"}
                    </Text>
                    <Text style={styles.colMain}>
                      {p.durationDays ? `${p.durationDays}d bleeding` : "End not logged"}
                      {p.cycleLengthDays ? ` · ${p.cycleLengthDays}d cycle` : ""}
                    </Text>
                    <Text style={styles.colMeta}>{p.notes ?? "—"}</Text>
                  </View>
                ))}
              </>
            )}

            {model.heavyOrNotableBleeding.length > 0 ? (
              <View style={{ marginTop: 8 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 3 }}>
                  Notable daily bleeding &amp; pain logs:
                </Text>
                {model.heavyOrNotableBleeding.slice(0, 15).map((b) => (
                  <Text key={b.id} style={styles.bullet}>
                    • {b.date}: Flow {b.flowLevel.replace("_", " ")}
                    {b.painScore !== undefined ? ` · Pain ${b.painScore}/10` : ""}
                    {b.padChangeUnder2Hours ? " · Pad/tampon every 1–2h" : ""}
                    {b.disruptsDailyLife ? " · Disrupted daily life" : ""}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Symptoms & Clinical Concerns */}
        {model.sections.includeSymptoms ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recorded Symptoms &amp; Concerns</Text>
            <Text style={styles.tag}>
              User-entered symptom logs (severity 1–5) and separate clinical concerns.
            </Text>
            {model.topSymptoms.length === 0 ? (
              <Text>No symptoms recorded in this date range.</Text>
            ) : (
              model.topSymptoms.map((s) => (
                <Text key={s.label} style={styles.bullet}>
                  • {s.label}: {s.count} log(s), avg severity {s.avgSeverity}/5 (
                  {s.duringPeriodCount} during recorded period)
                </Text>
              ))
            )}
            {model.clinicalConcerns.length > 0 ? (
              <View style={{ marginTop: 6 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 3 }}>
                  Separate clinician discussion concerns (not labelled as PCOS):
                </Text>
                {model.clinicalConcerns.map((c) => (
                  <Text key={c.id} style={styles.bullet}>
                    • {c.date}: {c.notes}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Health Records */}
        {model.sections.includeHealthRecords ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Lab Results &amp; Ultrasound Notes</Text>
            <Text style={styles.tag}>
              User-entered records preserved with original value, unit, reference range, date, and source.
            </Text>
            {model.healthRecords.length === 0 ? (
              <Text>No lab or ultrasound records in this date range.</Text>
            ) : (
              <>
                <View style={styles.rowHeader}>
                  <Text style={styles.colDate}>Date</Text>
                  <Text style={styles.colMain}>Test / Report &amp; Result</Text>
                  <Text style={styles.colMeta}>Reference &amp; Source</Text>
                </View>
                {model.healthRecords.map((r) => (
                  <View key={r.id} style={styles.row}>
                    <Text style={styles.colDate}>{r.date}</Text>
                    <Text style={styles.colMain}>
                      {r.title}
                      {r.value ? `: ${r.value} ${r.unit ?? ""}` : ""}
                      {r.notes ? `\n${r.notes}` : ""}
                    </Text>
                    <Text style={styles.colMeta}>
                      {[r.referenceRange ? `Ref: ${r.referenceRange}` : null, r.source]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
        ) : null}

        {/* Medications */}
        {model.sections.includeMedications ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Clinician-Prescribed Medication History</Text>
            <Text style={styles.tag}>
              User-maintained record of clinician-prescribed medications.
            </Text>
            {model.medications.length === 0 ? (
              <Text>No medications listed.</Text>
            ) : (
              model.medications.map((m) => (
                <Text key={m.id} style={styles.bullet}>
                  • {m.name} ({m.isActive ? "Current" : "Past"})
                  {m.dosage ? ` — ${m.dosage}` : ""}
                  {m.frequency ? `, ${m.frequency}` : ""}
                  {m.prescribedBy ? ` (Prescribed by ${m.prescribedBy})` : ""}
                </Text>
              ))
            )}
          </View>
        ) : null}

        {/* Questions for Clinician */}
        {model.sections.includeQuestions ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Questions for Clinician</Text>
            <Text style={styles.tag}>User-prepared discussion items.</Text>
            {model.questions.length === 0 ? (
              <Text>No questions added.</Text>
            ) : (
              model.questions.map((q) => (
                <Text key={q.id} style={styles.bullet}>
                  {q.isAnswered ? "[x]" : "[ ]"} {q.question}
                </Text>
              ))
            )}
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>{model.attribution} · User-entered personal health summary</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function generateDoctorReportPdfBlob(
  model: DoctorReportModel
): Promise<Blob> {
  return pdf(<DoctorVisitPdfDocument model={model} />).toBlob();
}
