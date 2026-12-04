"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  FileText,
  Info,
  Moon,
  Sparkles,
} from "lucide-react";
import {
  buildInsightsSummary,
  resolveDateRange,
  type InsightsRangeKey,
} from "@/lib/calculations/insights";
import {
  formatDisplayDate,
  formatMinutesAsHours,
  getTodayIsoDate,
} from "@/lib/calculations/dates";
import { db } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const RANGE_OPTIONS: { key: InsightsRangeKey; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "3m", label: "3 months" },
  { key: "6m", label: "6 months" },
  { key: "all", label: "All time" },
];

export function InsightsView() {
  const today = getTodayIsoDate();
  const [range, setRange] = useState<InsightsRangeKey>("30d");
  const [showRawEntries, setShowRawEntries] = useState(false);

  const data = useLiveQuery(async () => {
    const [
      periods,
      bleedingLogs,
      symptomEntries,
      dailyCheckIns,
      mealEntries,
      hydrationLogs,
      activityEntries,
      sleepEntries,
      healthRecords,
      appointments,
    ] = await Promise.all([
      db.periods.toArray(),
      db.bleedingLogs.toArray(),
      db.symptomEntries.toArray(),
      db.dailyCheckIns.toArray(),
      db.mealEntries.toArray(),
      db.hydrationLogs.toArray(),
      db.activityEntries.toArray(),
      db.sleepEntries.toArray(),
      db.healthRecords.orderBy("date").reverse().toArray(),
      db.appointments.orderBy("date").reverse().toArray(),
    ]);
    return {
      periods,
      bleedingLogs,
      symptomEntries,
      dailyCheckIns,
      mealEntries,
      hydrationLogs,
      activityEntries,
      sleepEntries,
      healthRecords,
      appointments,
    };
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    const allDates = [
      ...data.periods.map((p) => p.startDate),
      ...data.bleedingLogs.map((b) => b.date),
      ...data.symptomEntries.map((s) => s.date),
      ...data.dailyCheckIns.map((c) => c.date),
      ...data.sleepEntries.map((s) => s.date),
      ...data.activityEntries.map((a) => a.date),
    ];
    const { startDate, endDate } = resolveDateRange(range, allDates, today);
    return buildInsightsSummary({
      startDate,
      endDate,
      ...data,
    });
  }, [data, range, today]);

  if (!data || !summary) {
    return <LoadingState label="Preparing your personal patterns..." />;
  }

  const hasCycleChart = summary.cycleChartData.some(
    (c) => c.cycleLengthDays !== null || c.periodDurationDays !== null
  );
  const hasPainChart = summary.loggedPainDays > 0;
  const hasSleepChart = summary.loggedSleepDays > 0;
  const symptomsInRange = data.symptomEntries
    .filter((s) => s.date >= summary.startDate && s.date <= summary.endDate)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">Personal insights</h1>
          <p className="mt-1 text-sm text-muted">
            Factual patterns from your recorded logs—never causal claims or diagnoses.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/insights/report">
            <FileText className="h-4 w-4" />
            Doctor visit PDF
          </Link>
        </Button>
      </div>

      {/* Date range selector (Radix Tabs) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={range}
          onValueChange={(v) => setRange(v as InsightsRangeKey)}
        >
          <TabsList aria-label="Insights date range">
            {RANGE_OPTIONS.map((opt) => (
              <TabsTrigger key={opt.key} value={opt.key}>
                {opt.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <span className="text-xs text-muted">
          {formatDisplayDate(summary.startDate)} &ndash; {formatDisplayDate(summary.endDate)}
        </span>
      </div>

      {/* Honest Data Gaps Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-border-soft bg-lavender-soft/60 p-3.5 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-lavender-strong" />
        <span>{summary.dataGapsNote}</span>
      </div>

      {/* 2-Column Desktop Analytics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* Menstrual Cycle Trends */}
        <Card>
        <CardHeader>
          <CardTitle>Cycle length &amp; period duration</CardTitle>
          <CardDescription>
            Cycle length is Day 1 of one recorded period to Day 1 of the next.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasCycleChart ? (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="Add more period dates to view cycle trends"
              description="Once you have recorded at least two period start dates in this range, cycle length and duration trends will appear here."
              action={
                <Button asChild size="sm" variant="secondary">
                  <Link href="/cycle">Log a period</Link>
                </Button>
              }
              className="py-7"
            />
          ) : (
            <div className="space-y-2">
              <div
                className="h-64 w-full"
                role="img"
                aria-label={`Cycle length and period duration chart with ${summary.cycleChartData.length} recorded periods`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.cycleChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} unit="d" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-soft)",
                        color: "var(--text-primary)",
                        borderRadius: "12px",
                      }}
                    />
                    <Bar
                      dataKey="cycleLengthDays"
                      name="Cycle length (days)"
                      fill="var(--brand-lavender-strong)"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="periodDurationDays"
                      name="Period duration (days)"
                      fill="var(--accent-rose)"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <details className="text-xs text-muted">
                <summary className="cursor-pointer font-semibold text-lavender-strong">
                  View accessible cycle data table
                </summary>
                <table className="mt-2 w-full text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-border-soft">
                      <th className="py-1 pr-3">Period start</th>
                      <th className="py-1 pr-3">Bleeding days</th>
                      <th className="py-1">Cycle length</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.cycleChartData.map((row) => (
                      <tr key={row.startDate} className="border-b border-border-soft/60">
                        <td className="py-1 pr-3">{row.startDate}</td>
                        <td className="py-1 pr-3">{row.periodDurationDays ?? "—"}</td>
                        <td className="py-1">{row.cycleLengthDays ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pain Intensity Trend (preserves gaps via connectNulls={false}) */}
      <Card className="cv-auto">
        <CardHeader>
          <CardTitle>Pain intensity over time (0–10)</CardTitle>
          <CardDescription>
            {summary.loggedPainDays} day{summary.loggedPainDays === 1 ? "" : "s"} with pain
            scores recorded in this range. Blank breaks indicate unlogged days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasPainChart ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas p-4 text-sm text-muted">
              <span>No pain intensity scores logged during this period.</span>
              <Button asChild size="sm" variant="outline">
                <Link href="/log">Log check-in</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <div
                className="h-56 w-full"
                role="img"
                aria-label={`Pain intensity chart across ${summary.loggedPainDays} logged days`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      minTickGap={20}
                    />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-soft)",
                        color: "var(--text-primary)",
                        borderRadius: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="painScore"
                      name="Pain (0–10)"
                      stroke="var(--accent-rose-strong)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "var(--accent-rose-strong)" }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <details className="text-xs text-muted">
                <summary className="cursor-pointer font-semibold text-lavender-strong">
                  View accessible pain data table
                </summary>
                <table className="mt-2 w-full text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-border-soft">
                      <th className="py-1 pr-3">Date</th>
                      <th className="py-1">Pain score (0–10)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.dailySeries
                      .filter((p) => p.painScore !== null)
                      .slice(-20)
                      .map((row) => (
                        <tr key={row.date} className="border-b border-border-soft/60">
                          <td className="py-1 pr-3">{row.date}</td>
                          <td className="py-1">{row.painScore} / 10</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </details>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Most-Recorded Symptoms + Non-Causal Co-occurrence */}
      <Card className="cv-auto">
        <CardHeader>
          <CardTitle>Most-recorded symptoms</CardTitle>
          <CardDescription>
            Shows how often each symptom appeared alongside recorded period days vs. outside
            them. These appeared together in your logs and do not imply a medical cause.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {summary.topSymptoms.length === 0 ? (
            <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
              No symptoms logged in this date range.
            </p>
          ) : (
            <div className="space-y-2.5">
              {summary.topSymptoms.map((sym) => (
                <div
                  key={sym.symptomKey}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-soft bg-canvas px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{sym.symptomLabel}</p>
                    <p className="text-xs text-muted">
                      Avg severity {sym.avgSeverity}/5 · {sym.duringPeriodCount} during
                      recorded period · {sym.outsidePeriodCount} outside
                    </p>
                  </div>
                  <Badge variant="lavender">
                    {sym.count} log{sym.count === 1 ? "" : "s"}
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {symptomsInRange.length > 0 ? (
            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                aria-expanded={showRawEntries}
                onClick={() => setShowRawEntries((v) => !v)}
              >
                {showRawEntries
                  ? "Hide underlying symptom entries"
                  : `Inspect ${symptomsInRange.length} underlying symptom entries`}
              </Button>
              {showRawEntries ? (
                <div className="mt-3 max-h-60 overflow-y-auto overscroll-contain divide-y divide-border-soft rounded-xl border border-border-soft bg-surface">
                  {symptomsInRange.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                    >
                      <span className="font-medium text-ink">
                        {formatDisplayDate(s.date)} · {s.symptomLabel}
                      </span>
                      <span className="text-muted">Severity {s.severity}/5</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Lifestyle Summary & Sleep Chart */}
      <Card className="cv-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-lavender-strong" />
            Lifestyle patterns
          </CardTitle>
          <CardDescription>
            Descriptive summary of logged sleep, movement, meals, and water.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-subtle/60 p-4 sm:grid-cols-4 tabular-nums">
            <div>
              <p className="text-[11px] text-muted">Avg. logged sleep</p>
              <p className="mt-0.5 text-base font-bold text-ink">
                {summary.avgSleepHours !== null ? `${summary.avgSleepHours}h` : "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Movement logged</p>
              <p className="mt-0.5 text-base font-bold text-ink">
                {formatMinutesAsHours(summary.totalActivityMinutes)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Days with meals</p>
              <p className="mt-0.5 text-base font-bold text-ink">
                {summary.mealLoggedDays}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted">Days with water</p>
              <p className="mt-0.5 text-base font-bold text-ink">
                {summary.hydrationLoggedDays}
              </p>
            </div>
          </div>

          {hasSleepChart ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Moon className="h-3.5 w-3.5 text-lavender-strong" />
                Sleep duration (hours)
              </p>
              <div
                className="h-52 w-full"
                role="img"
                aria-label={`Sleep duration chart across ${summary.loggedSleepDays} logged nights, average ${summary.avgSleepHours ?? "none"} hours`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={summary.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-soft)" />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      minTickGap={20}
                    />
                    <YAxis domain={[0, 12]} tick={{ fontSize: 11, fill: "var(--text-muted)" }} unit="h" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-soft)",
                        color: "var(--text-primary)",
                        borderRadius: "12px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="sleepHours"
                      name="Sleep (hours)"
                      stroke="var(--brand-lavender-strong)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "var(--brand-lavender-strong)" }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <details className="text-xs text-muted">
                <summary className="cursor-pointer font-semibold text-lavender-strong">
                  View accessible sleep data table
                </summary>
                <table className="mt-2 w-full text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-border-soft">
                      <th className="py-1 pr-3">Date</th>
                      <th className="py-1">Hours slept</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.dailySeries
                      .filter((p) => p.sleepHours !== null)
                      .slice(-20)
                      .map((row) => (
                        <tr key={row.date} className="border-b border-border-soft/60">
                          <td className="py-1 pr-3">{row.date}</td>
                          <td className="py-1">{row.sleepHours}h</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </details>
            </div>
          ) : null}
        </CardContent>
      </Card>
      </div>

      {/* Health Records Snapshot + Doctor Visit CTA */}
      <Card className="cv-auto border-lavender/40 bg-lavender-soft/45">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ink">
              Prepare for your next appointment
            </h2>
            <p className="text-sm text-muted">
              {data.healthRecords.length} health record
              {data.healthRecords.length === 1 ? "" : "s"} and {data.appointments.length}{" "}
              appointment{data.appointments.length === 1 ? "" : "s"} saved locally. Preview
              and export a concise, factual PDF report anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/profile/records">Open health records</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/insights/report">
                <FileText className="h-4 w-4" />
                Build Doctor Visit PDF
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
