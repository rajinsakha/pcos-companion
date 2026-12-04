"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Download,
  Printer,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { addDays, formatDisplayDate, getTodayIsoDate } from "@/lib/calculations/dates";
import { DEFAULT_PROFILE_ID, db } from "@/lib/db/schema";
import {
  buildDoctorReportModel,
  type ReportSectionOptions,
} from "@/lib/pdf/report-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ErrorBanner, LoadingState, SuccessBanner } from "@/components/ui/states";

export function ReportBuilderView() {
  const today = getTodayIsoDate();
  const [startDate, setStartDate] = useState(addDays(today, -89));
  const [endDate, setEndDate] = useState(today);
  const [sections, setSections] = useState<ReportSectionOptions>({
    includeCycle: true,
    includeSymptoms: true,
    includeLifestyle: true,
    includeHealthRecords: true,
    includeMedications: true,
    includeQuestions: true,
  });
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [
      profile,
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
    ] = await Promise.all([
      db.profile.get(DEFAULT_PROFILE_ID),
      db.periods.toArray(),
      db.bleedingLogs.toArray(),
      db.symptomEntries.toArray(),
      db.clinicalConcerns.toArray(),
      db.dailyCheckIns.toArray(),
      db.mealEntries.toArray(),
      db.hydrationLogs.toArray(),
      db.activityEntries.toArray(),
      db.sleepEntries.toArray(),
      db.healthRecords.toArray(),
      db.medications.toArray(),
      db.appointments.toArray(),
      db.clinicianQuestions.toArray(),
    ]);
    return {
      profile,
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
    };
  }, []);

  const model = useMemo(() => {
    if (!data || !startDate || !endDate || endDate < startDate) return null;
    return buildDoctorReportModel({
      startDate,
      endDate,
      sections,
      ...data,
    });
  }, [data, startDate, endDate, sections]);

  if (!data) {
    return <LoadingState label="Preparing doctor visit report builder..." />;
  }

  async function handleExportPdf(mode: "download" | "share") {
    if (!model) return;
    setExporting(true);
    setError(null);
    setFeedback(null);
    try {
      // Lazy-load @react-pdf/renderer exclusively in the browser when requested
      const { generateDoctorReportPdfBlob } = await import(
        "@/lib/pdf/doctor-visit-pdf"
      );
      const blob = await generateDoctorReportPdfBlob(model);
      const filename = `${BRAND.filePrefix}-report-${model.startDate}-to-${model.endDate}.pdf`;

      if (mode === "share" && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], filename, { type: "application/pdf" });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${BRAND.name} Clinician Summary`,
            files: [file],
          });
          setFeedback("Report shared via device share sheet.");
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setFeedback("PDF report generated locally and downloaded.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User dismissed native share sheet cleanly
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Could not generate PDF report. You can also use Print."
      );
    } finally {
      setExporting(false);
    }
  }

  const toggleMeta: { key: keyof ReportSectionOptions; label: string }[] = [
    { key: "includeCycle", label: "Cycle & bleeding history" },
    { key: "includeSymptoms", label: "Symptoms & clinical concerns" },
    { key: "includeLifestyle", label: "Lifestyle summary" },
    { key: "includeHealthRecords", label: "Labs & ultrasound records" },
    { key: "includeMedications", label: "Prescribed medications" },
    { key: "includeQuestions", label: "Questions for clinician" },
  ];

  return (
    <div className="space-y-6">
      <div className="print-hide">
        <Link
          href="/insights"
          className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-lavender-strong hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Insights
        </Link>
        <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          Doctor visit report
        </h1>
        <p className="mt-1 text-sm text-muted">
          Choose a date range, review the preview below, and export a concise PDF locally
          on your device. Reports are never sent automatically.
        </p>
      </div>

      {feedback ? <SuccessBanner message={feedback} onDismiss={() => setFeedback(null)} /> : null}
      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      {/* Side-by-side Controls & Live Document Preview on Desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Controls */}
        <Card className="lg:col-span-5 lg:sticky lg:top-8 print-hide">
        <CardHeader>
          <CardTitle>Report range &amp; sections</CardTitle>
          <CardDescription>
            Generated 100% offline in your browser—no data leaves your device.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="report-start">Start date</FieldLabel>
              <Input
                id="report-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="report-end">End date</FieldLabel>
              <Input
                id="report-end"
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStartDate(addDays(today, -29));
                setEndDate(today);
              }}
            >
              Last 30 days
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStartDate(addDays(today, -89));
                setEndDate(today);
              }}
            >
              Last 3 months
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStartDate(addDays(today, -179));
                setEndDate(today);
              }}
            >
              Last 6 months
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {toggleMeta.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-border-soft bg-canvas px-3.5 py-2.5"
              >
                <span className="text-xs font-medium text-ink">{item.label}</span>
                <Switch
                  aria-label={`Include ${item.label}`}
                  checked={sections[item.key]}
                  onCheckedChange={(checked) =>
                    setSections((prev) => ({ ...prev, [item.key]: checked }))
                  }
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Live Preview (Mandatory before export per Page 8) */}
      <div className="lg:col-span-7">
      {!model ? (
        <ErrorBanner message="End date must be on or after start date to preview the report." />
      ) : (
        <Card className="border-lavender/40">
          <CardHeader className="border-b border-border-soft bg-lavender-soft/45 rounded-t-2xl">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="text-lg">
                  Clinician Visit Health Summary
                </CardTitle>
                <CardDescription className="mt-1">
                  {model.attribution} · Generated {formatDisplayDate(today)} · Range:{" "}
                  {formatDisplayDate(model.startDate)} – {formatDisplayDate(model.endDate)}
                </CardDescription>
              </div>
              <Badge variant="lavender">Preview</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-5 text-sm">
            <div className="flex items-start gap-2 rounded-xl bg-subtle p-3 text-xs text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
              <span>{model.disclaimer}</span>
            </div>

            {/* Calculated Summaries */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-ink">Calculated summaries</h3>
                <Badge variant="muted">Calculated</Badge>
              </div>
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-subtle/60 p-3.5 sm:grid-cols-2 text-xs tabular-nums">
                <div>
                  <span className="text-muted">Cycle length range: </span>
                  <strong className="text-ink">
                    {model.calculatedSummaries.cycleLengthRangeLabel}
                  </strong>
                </div>
                <div>
                  <span className="text-muted">Avg. period duration: </span>
                  <strong className="text-ink">
                    {model.calculatedSummaries.averagePeriodDurationLabel}
                  </strong>
                </div>
                <div>
                  <span className="text-muted">Pain logs: </span>
                  <strong className="text-ink">
                    {model.calculatedSummaries.loggedPainDays} days
                    {model.calculatedSummaries.peakPainScore !== null
                      ? ` (peak ${model.calculatedSummaries.peakPainScore}/10)`
                      : ""}
                  </strong>
                </div>
                {sections.includeLifestyle ? (
                  <div>
                    <span className="text-muted">Lifestyle: </span>
                    <strong className="text-ink">
                      Sleep avg {model.calculatedSummaries.avgSleepHoursLabel} ·{" "}
                      {model.calculatedSummaries.totalActivityMinutes}m movement ·{" "}
                      {model.calculatedSummaries.mealLoggedDays} meal days
                    </strong>
                  </div>
                ) : null}
              </div>
            </div>

            {sections.includeCycle ? (
              <div className="space-y-1.5 border-t border-border-soft pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">
                    Menstrual history ({model.periods.length})
                  </h3>
                  <Badge variant="rose">User-entered</Badge>
                </div>
                {model.periods.length === 0 ? (
                  <p className="text-xs text-muted">No periods recorded in this range.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-ink">
                    {model.periods.map((p, i) => (
                      <li key={i}>
                        {formatDisplayDate(p.startDate)}
                        {p.endDate ? ` – ${formatDisplayDate(p.endDate)}` : " (ongoing)"}
                        {p.durationDays ? ` · ${p.durationDays}d bleeding` : ""}
                        {p.cycleLengthDays ? ` · ${p.cycleLengthDays}d cycle` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {sections.includeSymptoms ? (
              <div className="space-y-1.5 border-t border-border-soft pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">
                    Top symptoms ({model.topSymptoms.length})
                  </h3>
                  <Badge variant="rose">User-entered</Badge>
                </div>
                {model.topSymptoms.length === 0 ? (
                  <p className="text-xs text-muted">No symptoms recorded in this range.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-ink">
                    {model.topSymptoms.map((s) => (
                      <li key={s.label}>
                        {s.label}: {s.count} log(s), avg severity {s.avgSeverity}/5
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {sections.includeHealthRecords ? (
              <div className="space-y-1.5 border-t border-border-soft pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">
                    Lab &amp; ultrasound records ({model.healthRecords.length})
                  </h3>
                  <Badge variant="rose">User-entered</Badge>
                </div>
                {model.healthRecords.length === 0 ? (
                  <p className="text-xs text-muted">No health records in this range.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-ink">
                    {model.healthRecords.map((r) => (
                      <li key={r.id}>
                        {formatDisplayDate(r.date)} · <strong>{r.title}</strong>
                        {r.value ? `: ${r.value} ${r.unit ?? ""}` : ""}
                        {r.referenceRange ? ` (Ref: ${r.referenceRange})` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {sections.includeMedications ? (
              <div className="space-y-1.5 border-t border-border-soft pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">
                    Clinician-prescribed medications ({model.medications.length})
                  </h3>
                  <Badge variant="rose">User-entered</Badge>
                </div>
                {model.medications.length === 0 ? (
                  <p className="text-xs text-muted">No medications recorded.</p>
                ) : (
                  <ul className="space-y-1 text-xs text-ink">
                    {model.medications.map((m) => (
                      <li key={m.id}>
                        <strong>{m.name}</strong> ({m.isActive ? "Current" : "Past"})
                        {m.dosage ? ` — ${m.dosage}` : ""}
                        {m.frequency ? `, ${m.frequency}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {sections.includeQuestions ? (
              <div className="space-y-1.5 border-t border-border-soft pt-4">
                <h3 className="font-semibold text-ink">
                  Questions for clinician ({model.questions.length})
                </h3>
                {model.questions.length === 0 ? (
                  <p className="text-xs text-muted">
                    None listed yet.{" "}
                    <Link href="/profile/records" className="text-lavender-strong underline">
                      Add questions in Health Records
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="list-disc pl-5 space-y-1 text-xs text-ink">
                    {model.questions.map((q) => (
                      <li key={q.id}>{q.question}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {/* Explicit User-Initiated Export Actions */}
            <div className="flex flex-wrap gap-2.5 border-t border-border-soft pt-4 print-hide">
              <Button
                disabled={exporting}
                onClick={() => handleExportPdf("download")}
              >
                <Download className="h-4 w-4" />
                {exporting ? "Generating PDF..." : "Download PDF"}
              </Button>
              <Button
                variant="secondary"
                disabled={exporting}
                onClick={() => handleExportPdf("share")}
              >
                <Share2 className="h-4 w-4" />
                Share / Save to Files
              </Button>
              <Button
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Print preview
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
      </div>
    </div>
  );
}
